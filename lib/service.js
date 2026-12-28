// Orchestrator: status, refresh, diff, upload preview/upload, apply and actions.
import fs from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import path from 'node:path';
import {
  SELF_DATA_DIR, SELF_PACKAGE, SCHEMA_VERSION, DEFAULT_SETTINGS, DATA_LIMITS, PLUGIN_ACTION_TIMEOUT_MS,
} from './constants.js';
import {
  SyncError, Mutex, toSyncError, errorToWire, normalizeSettings, isPlainObject, deepClone,
  canonicalJson, nowIso, safeName, sha256Bytes, sha256Hex, shortHash, isSafeRelPath, sortKeysDeep, randomId,
} from './util.js';
import {
  EMPTY_REMOTE, ensureComparisonKey, ensureDevice, readBaseline, writeBaseline, readLast, writeLast, getProfileBaseline,
  ensureBasePlugin, ensureProfileBaseline, readProfileTree, readRemoteDataBlob,
  buildConfigFile, buildSettingFile, buildDataTree, writeProfileTree, profileDirInRepo,
  readSelections, writeSelections, readStoredPassphrase, writeStoredPassphrase,
} from './store.js';
import {
  captureLocalSnapshot, publicPluginList, primaryDataDir, resolvePluginDataDir, removePluginDataDir,
} from './snapshot.js';
import {
  comparePlugins, compareVersions, deletionPaths, configStateFor, dataStateFor, publicEntries, versionsDiffer,
  hashEntries, localFileMap, remoteFileMap, computeFileStates, aggregateDataState, diffConfigs, localConfigSecretPayload, unavailableSecretArrays,
} from './compare.js';
import { diffJson, lineDiff } from './diff.js';
import {
  encryptEnvelope, decryptEnvelope, configAad, dataAad, settingsAad, envelopeFingerprint,
} from './secrets.js';
import {
  SETTING_SOURCES, getSettingSourceDef, compareSettingSources, applySettingSource, keepLocalSetting,
} from './settings.js';
import {
  hasPendingUpload, isGitRepo, currentHead, syncFromRemote, commitAndPush,
} from './git.js';
import {
  installPlugin, removePlugin, upgradePlugin, setPluginEnabled, applyConfig, applyData,
  keepLocalConfig, summarizeChange,
} from './actions.js';
import { openDirectory as defaultOpenDirectory } from './open-directory.js';

// These opaque stamps expire on restart and never expose an unkeyed digest of secrets.
const sessionKey = randomBytes(32);
function sessionStamp(value) {
  return createHmac('sha256', sessionKey).update(canonicalJson(value)).digest('hex');
}

// Actions that run through the DSH plugin manager get their own lock, so a slow or stuck
// install/upgrade never blocks config/data sync operations (and vice versa).
const PLUGIN_MANAGER_ACTIONS = new Set(['install', 'remove', 'upgrade', 'set-enabled']);
const REQUEST_ID_RE = /^[A-Za-z0-9-]{8,80}$/;
function safeRequestId(value) {
  return typeof value === 'string' && REQUEST_ID_RE.test(value) ? value : randomId();
}
function errorMessageOf(err) {
  if (err instanceof Error) return err.message;
  return String(err);
}

function shellQuote(arg) {
  return /^[A-Za-z0-9_./:@=+-]+$/.test(arg) ? arg : JSON.stringify(arg);
}

function commandLine(argv) {
  return argv.map((part) => shellQuote(String(part))).join(' ');
}

function truncateDetailOutput(text, max = 60000) {
  if (typeof text !== 'string' || text.length <= max) return typeof text === 'string' ? text : '';
  return `…(${text.length - max} chars omitted)\n${text.slice(text.length - max)}`;
}

/**
 * Listen to DSH plugin-manager install-log events for the duration of one action.
 * Events provide the exact pnpm argv/output; packageResult remains the fallback.
 */
function createPluginLogCollector(pluginManager, requestId) {
  const jobs = new Map();
  let dispose = () => {};
  try {
    const owner = pluginManager && pluginManager.ownerContext;
    if (owner && typeof owner.on === 'function') {
      const listener = (event) => {
        if (!isPlainObject(event)) return;
        if (requestId && typeof event.requestId === 'string' && event.requestId !== '' && event.requestId !== requestId) return;
        const jobId = typeof event.jobId === 'string' && event.jobId ? event.jobId : 'default';
        let job = jobs.get(jobId);
        if (!job) {
          job = { argv: [], cwd: null, output: '', exitCode: null };
          jobs.set(jobId, job);
        }
        if (Array.isArray(event.argv) && event.argv.length > 0) job.argv = event.argv.map(String);
        if (typeof event.cwd === 'string' && event.cwd) job.cwd = event.cwd;
        if (typeof event.text === 'string' && event.text) job.output += event.text;
        if (event.exitCode !== undefined) job.exitCode = event.exitCode;
      };
      const maybeOff = owner.on('plugin-manager/install-log', listener);
      if (typeof maybeOff === 'function') dispose = maybeOff;
      else dispose = () => { try { owner.off?.('plugin-manager/install-log', listener); } catch { /* ignore */ } };
    }
  } catch { /* log capture is best-effort */ }

  const details = (result = null) => {
    const list = [...jobs.values()];
    const registries = Array.isArray(result?.registries)
      ? result.registries.filter((r) => typeof r === 'string')
      : [];
    let commands = list.map((job) => (job.argv.length ? commandLine(job.argv) : '')).filter(Boolean);
    if (commands.length === 0) {
      const spec = typeof result?.spec === 'string' ? result.spec : '';
      if (spec) {
        const regs = registries.length > 0 ? registries : [null];
        commands = regs.map((reg) => `pnpm add ${shellQuote(spec)} --save-exact${reg ? ` --registry=${shellQuote(reg)}` : ''}`);
      }
    }
    const parts = [];
    for (const job of list) {
      const cmd = job.argv.length > 0 ? `$ ${commandLine(job.argv)}` : '';
      const text = job.output ? job.output.trimEnd() : '';
      if (cmd || text) parts.push([cmd, text].filter(Boolean).join('\n'));
    }
    const pkg = result?.packageResult && typeof result.packageResult === 'object' ? result.packageResult : null;
    let output = parts.join('\n\n');
    if (!output && pkg && typeof pkg.output === 'string') output = pkg.output;
    if (!output && result?.error && typeof result.error.diagnostic === 'string') output = result.error.diagnostic;
    const lastJob = list.length > 0 ? list[list.length - 1] : null;
    const exitCode = pkg && typeof pkg.exitCode === 'number' ? pkg.exitCode : (lastJob ? lastJob.exitCode : null);
    return {
      commands,
      registries,
      exitCode: typeof exitCode === 'number' ? exitCode : null,
      timedOut: !!(pkg && pkg.timedOut === true),
      truncated: !!(pkg && pkg.truncated === true),
      logPath: pkg && typeof pkg.logPath === 'string' ? pkg.logPath : null,
      output: truncateDetailOutput(output),
    };
  };

  return {
    liveDetails() {
      if (jobs.size === 0) return null;
      const d = details();
      return d.commands.length > 0 || d.output ? d : null;
    },
    snapshot(result) { return details(result); },
    dispose() { try { dispose(); } catch { /* ignore */ } },
  };
}

function configInput(cfg) {
  return {
    entries: publicEntries(cfg),
    secrets: localConfigSecretPayload(cfg?.entries),
    skipped: Object.entries(cfg?.entries || {}).filter(([, e]) => e?.unsyncableReason).map(([id]) => id).sort(),
  };
}

function uploadStamp(local, settings, selected, passphrase, head) {
  const { gitUrl, branch, subdir, syncSecrets } = settings;
  const configs = {}, data = {}, sources = {};
  for (const { name } of local.plugins) {
    if (aspectSelected(selected, name, 'config')) configs[name] = configInput(local.configs[name]);
    if (aspectSelected(selected, name, 'data')) {
      const dir = local.data[name];
      data[name] = { files: localFileMap(dir, syncSecrets), incomplete: !!dir?.incomplete };
    }
  }
  for (const id of settingSourceIds(local, null)) {
    if (aspectSelected(selected, 'source:' + id, 'config')) sources[id] = configInput(local.settings[id]);
  }
  return sessionStamp({
    gitUrl, branch, subdir, head, profile: local.profile, device: local.device, dshVersion: local.dshVersion,
    syncSecrets, passphrase: syncSecrets ? passphrase : '', selected, plugins: publicPluginList(local), configs, data, sources,
  });
}

// Fingerprints of the compared local/remote sides at diff time; returned by /diff and checked when the
// diff dialog's apply action arrives, so edits made after viewing the diff are not silently overwritten.
function localPluginStamp(local, plugin, encryptionEnabled) {
  const cfg = configInput(local?.configs?.[plugin]);
  const files = localFileMap(local?.data?.[plugin] ?? null, encryptionEnabled);
  return sessionStamp({ cfg, files, plugin, version: local.plugins.find((p) => p.name === plugin)?.version });
}

function remotePluginStamp(remote, plugin) {
  const cfg = remote?.configs?.[plugin] ?? null;
  const data = remote?.data?.[plugin] ?? null;
  const files = remoteFileMap(data, null);
  return sha256Hex(canonicalJson({
    plugin, record: remote.plugins?.find((p) => p.name === plugin) ?? null,
    deletedConfig: remote.deletions?.configs?.[plugin], deletedData: remote.deletions?.data?.[plugin],
    cfg: sortKeysDeep(publicEntries(cfg)),
    cfgEnv: envelopeFingerprint(cfg?.secrets) ?? null,
    files: sortKeysDeep(files),
    dataEnv: envelopeFingerprint(data?.secretsEnvelope) ?? null,
  }));
}

function configStamp(entry) {
  return sessionStamp({
    known: entry?.config !== undefined,
    config: entry?.config ?? null,
    tag: entry?.configSecretsTag,
    envelope: entry?.configSecretsEnvHash,
    resolution: entry?.configResolution,
  });
}

function settingStamp(sourceId, local, remote) {
  const localCfg = local?.settings?.[sourceId] ?? null;
  const remoteCfg = remote?.settings?.[sourceId] ?? null;
  const localStorage = isPlainObject(localCfg?.storage) ? localCfg.storage : null;
  return {
    local: sessionStamp({
      sourceId, cfg: configInput(localCfg),
      storageHash: localStorage ? (localStorage.fileHash ?? null) : null,
    }),
    remote: sha256Hex(canonicalJson({
      sourceId, deleted: remote.deletions?.settings?.[sourceId],
      entries: sortKeysDeep(publicEntries(remoteCfg)),
      env: envelopeFingerprint(remoteCfg?.secrets) ?? null,
    })),
  };
}

function assertUserPlugin(plugin) {
  if (typeof plugin !== 'string' || plugin === '') throw new SyncError('invalid-request', '缺少 plugin 参数。');
  return plugin;
}

function isSelfPluginName(name) {
  return name === SELF_PACKAGE || name === SELF_DATA_DIR;
}

// ---------------------------------------------------------------------------
// Upload plan builder (pure-ish, reads remote blobs from disk)
// ---------------------------------------------------------------------------

function throwIfApplyFailed(res) {
  if (res && res.ok === false) {
    const err = res.error || {};
    throw new SyncError(err.code || 'apply-config-failed', err.message || '应用配置失败，baseline 未更新。', { result: res });
  }
  return res;
}

function defaultAllSelected(selected) {
  return selected === undefined || selected === null;
}

function aspectSelected(selected, plugin, aspect) {
  if (defaultAllSelected(selected)) return true;
  if (!isPlainObject(selected)) return false;
  const item = selected[plugin];
  return isPlainObject(item) && item[aspect] === true;
}

function localDataSecretPayload(secretFiles) {
  const payload = {};
  for (const rel of Object.keys(secretFiles || {}).sort()) {
    const f = secretFiles[rel];
    if (!f || !Buffer.isBuffer(f.content)) continue;
    payload[rel] = {
      contentBase64: f.content.toString('base64'),
      sha256: f.sha256 ?? sha256Bytes(f.content),
      size: f.size ?? f.content.length,
    };
  }
  return Object.keys(payload).length > 0 ? payload : null;
}

function remoteConfigToFile(cfg) {
  return {
    schemaVersion: cfg.schemaVersion ?? SCHEMA_VERSION,
    plugin: cfg.plugin,
    pluginVersion: cfg.pluginVersion ?? null,
    capturedAt: cfg.capturedAt ?? null,
    entries: deepClone(cfg.entries || {}),
    ...(cfg.secrets ? { secrets: deepClone(cfg.secrets) } : {}),
  };
}

function remoteSettingToFile(cfg) {
  const def = getSettingSourceDef(cfg.source);
  return {
    schemaVersion: cfg.schemaVersion ?? SCHEMA_VERSION,
    source: cfg.source,
    kind: cfg.kind ?? def?.kind ?? null,
    labelKey: cfg.labelKey ?? def?.labelKey ?? null,
    requiresRestart: !!(cfg.requiresRestart ?? def?.requiresRestart),
    capturedAt: cfg.capturedAt ?? null,
    entries: deepClone(cfg.entries || {}),
    ...(cfg.secrets ? { secrets: deepClone(cfg.secrets) } : {}),
  };
}

function settingSourceIds(local, remote) {
  const ids = new Set([
    ...SETTING_SOURCES.map((s) => s.id),
    ...Object.keys(local?.settings || {}),
    ...Object.keys(remote?.settings || {}),
  ]);
  return Array.from(ids).sort((a, b) => {
    const order = SETTING_SOURCES.map((s) => s.id);
    const ai = order.indexOf(a);
    const bi = order.indexOf(b);
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    }
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function settingLocalSource(local, sourceId) {
  const src = local?.settings?.[sourceId];
  if (!src) return null;
  return isPlainObject(src.entries) && Object.keys(src.entries).length > 0 ? src : null;
}

function settingRemoteSource(remote, sourceId) {
  const src = remote?.settings?.[sourceId];
  return src && isPlainObject(src.entries) && Object.keys(src.entries).length > 0 ? src : null;
}

function remoteDataToTree(rd) {
  if (!rd) return null;
  const blobs = {};
  for (const meta of rd.manifest?.files || []) {
    if (meta.encrypted) continue;
    const blob = readRemoteDataBlob(rd, meta.path);
    if (!blob) throw new SyncError('corrupt-remote', `远程数据文件缺失：${meta.path}`);
    blobs[meta.path] = blob;
  }
  return {
    manifest: deepClone(rd.manifest),
    blobs,
    secretsEnvelope: rd.secretsEnvelope ? deepClone(rd.secretsEnvelope) : null,
  };
}

/**
 * Build the complete remote profile tree to upload, using current selections.
 * Returns { plan, changes, warnings, needsPassphrase }.
 */
export function buildUploadPlan({ local, remote, selected, passphrase = '', settings = DEFAULT_SETTINGS, now = Date.now }) {
  const syncSecrets = !!settings.syncSecrets;
  const hasPass = typeof passphrase === 'string' && passphrase !== '';
  // Preserved ciphertext addresses secrets by pointer in the OLD remote array.
  // Keep the whole aspect until the new array can be uploaded with fresh values.
  const wouldReuseArraySecrets = (next, previous) => !(syncSecrets && hasPass) && !!previous?.secrets
    && Object.entries(next?.entries || {}).some(([id, entry]) =>
      unavailableSecretArrays(previous.entries?.[id]?.effective, entry.effective).length > 0);
  const plan = {
    pluginsFile: {
      schemaVersion: SCHEMA_VERSION,
      profile: local.profile,
      capturedAt: local.capturedAt,
      device: local.device,
      dshVersion: local.dshVersion ?? null,
      plugins: publicPluginList(local).filter((p) => p && !isSelfPluginName(p.name)),
    },
    configs: {},
    data: {},
    settings: {},
  };
  const warnings = [];
  const skippedAspects = { configs: {}, data: {}, settings: {} };
  let needsPassphrase = false;
  let secretsPreserved = false;
  let localSecretsOmitted = 0;
  let encryptedLocalSecrets = 0;

  // This plugin's own config/data are never synced (even if present in a hand-crafted snapshot).
  const localPlugins = [...(local.plugins || [])]
    .filter((p) => p && typeof p.name === 'string' && !isSelfPluginName(p.name))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const p of localPlugins) {
    const name = p.name;
    const wantConfig = aspectSelected(selected, name, 'config');
    const wantData = aspectSelected(selected, name, 'data');
    const remoteCfg = remote.configs?.[name] || null;
    const remoteData = remote.data?.[name] || null;
    const localCfg = local.configs?.[name] || null;
    const localData = local.data?.[name] || null;
    const localCfgUnsyncable = Object.values(localCfg?.entries || {}).some((e) => isPlainObject(e) && e.unsyncableReason);

    // ---- config ----
    const unsafeArray = wantConfig && wouldReuseArraySecrets(localCfg, remoteCfg);
    if (wantConfig && (localCfgUnsyncable || unsafeArray)) {
      // A partial/unsyncable capture must never turn into a remote deletion.
      skippedAspects.configs[name] = true;
      if (remoteCfg) {
        plan.configs[name] = remoteConfigToFile(remoteCfg);
        if (remoteCfg.secrets) secretsPreserved = true;
      }
      if (unsafeArray && syncSecrets) needsPassphrase = true;
      warnings.push(unsafeArray
        ? `插件 ${name} 的密钥数组已变化，不能沿用远程旧密文。已跳过该配置，请开启密钥同步并输入口令后重试。`
        : `插件 ${name} 的配置包含不可序列化内容：本次已跳过该插件配置上传，并保留远程已有配置。`);
    } else if (wantConfig) {
      const entries = localCfg?.entries || {};
      const payload = localConfigSecretPayload(entries);
      let envelope = null;
      if (syncSecrets && hasPass && payload) {
        envelope = encryptEnvelope(payload, passphrase, configAad(name));
        encryptedLocalSecrets += 1;
      } else if (syncSecrets && !hasPass && payload) {
        needsPassphrase = true;
      }
      if (!(syncSecrets && hasPass) && remoteCfg?.secrets) {
        // Keep the remote encrypted secret payload (and marker values are already in local effective).
        envelope = deepClone(remoteCfg.secrets);
        secretsPreserved = true;
      }
      const file = buildConfigFile({
        plugin: name,
        pluginVersion: p.version ?? null,
        capturedAt: local.capturedAt,
        entries,
        secrets: envelope,
      });
      if (file) {
        plan.configs[name] = file;
      }
      if (!syncSecrets && payload) {
        warnings.push(`插件 ${name} 的配置包含 ${Object.keys(payload).length} 个配置行的密钥字段：未启用加密同步，公开 JSON 只写入隐藏标记，原值不会上传。`);
      }
      if (syncSecrets && !hasPass && payload) {
        warnings.push(`插件 ${name} 的配置包含密钥字段，但未提供口令：本次不会加密上传本机密钥原值。`);
      }
    } else if (remoteCfg) {
      plan.configs[name] = remoteConfigToFile(remoteCfg);
      if (remoteCfg.secrets) secretsPreserved = true;
    }

    // ---- data ----
    if (wantData && localData?.incomplete) {
      // Some files could not be read or were skipped by size limits: preserve remote data instead of deleting/partially overwriting it.
      skippedAspects.data[name] = true;
      if (remoteData) {
        plan.data[name] = remoteDataToTree(remoteData);
        if (remoteData.secretsEnvelope) secretsPreserved = true;
      }
      warnings.push(`插件 ${name} 的数据目录本次未能完整读取（存在不可读或超出限制的文件）：已跳过该插件数据上传，并保留远程已有数据。`);
    } else if (wantData) {
      const secretFiles = localData?.secretFiles || {};
      const secretKeys = Object.keys(secretFiles);
      const canEncryptLocal = syncSecrets && hasPass && secretKeys.length > 0;
      let envelope = null;
      let secretMetas = null;
      if (canEncryptLocal) {
        const payload = localDataSecretPayload(secretFiles);
        envelope = encryptEnvelope(payload, passphrase, dataAad(name));
        secretMetas = secretFiles;
        encryptedLocalSecrets += secretKeys.length;
      } else if (syncSecrets && !hasPass && secretKeys.length > 0) {
        needsPassphrase = true;
      }
      if (!(syncSecrets && hasPass) && (remoteData?.secretsEnvelope || (remoteData?.manifest?.files || []).some((f) => f.encrypted))) {
        // Preserve remote encrypted secret files and envelope when we cannot (or are not asked to) re-encrypt.
        envelope = remoteData.secretsEnvelope ? deepClone(remoteData.secretsEnvelope) : null;
        if (envelope) secretsPreserved = true;
        const preserved = {};
        for (const meta of remoteData.manifest?.files || []) {
          if (meta.encrypted) preserved[meta.path] = { size: meta.size, kind: meta.kind };
        }
        // Avoid clashing paths with new local public files (public wins).
        for (const pub of Object.keys(localData?.files || {})) delete preserved[pub];
        if (Object.keys(preserved).length > 0 || envelope) {
          secretMetas = { ...(secretMetas || {}), ...preserved };
        }
      }
      if (!syncSecrets && secretKeys.length > 0) {
        localSecretsOmitted += secretKeys.length;
        warnings.push(`插件 ${name} 识别到 ${secretKeys.length} 个密钥文件（${secretKeys.join('、')}）：未启用加密同步，已排除，不会写入远程公开文件。`);
      } else if (syncSecrets && !hasPass && secretKeys.length > 0) {
        localSecretsOmitted += secretKeys.length;
        warnings.push(`插件 ${name} 识别到 ${secretKeys.length} 个密钥文件，但未提供口令：本次未上传，已保留远程已有的加密密钥（如有）。`);
      }
      const hasPublic = localData && Object.keys(localData.files || {}).length > 0;
      const hasSecretToWrite = secretMetas && Object.keys(secretMetas).length > 0;
      if ((hasPublic || hasSecretToWrite) && (envelope || hasPublic)) {
        const tree = buildDataTree({
          plugin: name,
          pluginVersion: p.version ?? null,
          capturedAt: local.capturedAt,
          files: localData?.files || {},
          secretFiles: secretMetas || {},
          secretsEnvelope: envelope,
        });
        if (tree) plan.data[name] = tree;
      }
    } else if (remoteData) {
      plan.data[name] = remoteDataToTree(remoteData);
      if (remoteData.secretsEnvelope) secretsPreserved = true;
    }
  }

  // The installed list describes one device. Keep independently selected content
  // addressable even while that plugin is absent from the list.
  const installed = new Set(localPlugins.map((p) => p.name));
  const retained = [...new Set([...Object.keys(remote.configs || {}), ...Object.keys(remote.data || {})])]
    .filter((name) => !installed.has(name) && !isSelfPluginName(name)).sort();
  if (retained.length) plan.pluginsFile.retainedPlugins = retained;
  for (const name of retained) {
    const cfg = remote.configs?.[name];
    const data = remote.data?.[name];
    if (cfg) plan.configs[name] = remoteConfigToFile(cfg);
    if (data) plan.data[name] = remoteDataToTree(data);
    if (cfg?.secrets || data?.secretsEnvelope) secretsPreserved = true;
  }

  // ---- independent setting sources (builtin overrides + storage-domain settings) ----
  for (const sourceId of settingSourceIds(local, remote)) {
    const def = getSettingSourceDef(sourceId);
    const wantConfig = aspectSelected(selected, `source:${sourceId}`, 'config');
    const localSrc = settingLocalSource(local, sourceId);
    const remoteSrc = settingRemoteSource(remote, sourceId);
    const entries = localSrc?.entries || {};
    const localUnsyncable = Object.values(entries).some((e) => isPlainObject(e) && e.unsyncableReason);
    const label = def?.labelKey ?? sourceId;
    const unsafeArray = wantConfig && wouldReuseArraySecrets(localSrc, remoteSrc);
    if (wantConfig && (localUnsyncable || unsafeArray)) {
      // Corrupt/unsupported local settings must never delete a valid remote source.
      skippedAspects.settings[sourceId] = true;
      if (remoteSrc) {
        plan.settings[sourceId] = remoteSettingToFile(remoteSrc);
        if (remoteSrc.secrets) secretsPreserved = true;
      }
      if (unsafeArray && syncSecrets) needsPassphrase = true;
      warnings.push(unsafeArray
        ? `设置项 ${label} 的密钥数组已变化，不能沿用远程旧密文。已跳过该设置，请开启密钥同步并输入口令后重试。`
        : `设置项 ${label} 本机内容无法解析或包含不可同步的数据：本次已跳过该设置项上传，并保留远程已有内容。`);
    } else if (wantConfig) {
      const payload = localConfigSecretPayload(entries);
      let envelope = null;
      if (syncSecrets && hasPass && payload) {
        envelope = encryptEnvelope(payload, passphrase, settingsAad(sourceId));
        encryptedLocalSecrets += 1;
      } else if (syncSecrets && !hasPass && payload) {
        needsPassphrase = true;
      }
      if (!(syncSecrets && hasPass) && remoteSrc?.secrets) {
        envelope = deepClone(remoteSrc.secrets);
        secretsPreserved = true;
      }
      const file = buildSettingFile({
        source: sourceId,
        kind: def?.kind ?? remoteSrc?.kind ?? null,
        labelKey: def?.labelKey ?? remoteSrc?.labelKey ?? null,
        requiresRestart: !!(def?.requiresRestart ?? remoteSrc?.requiresRestart),
        capturedAt: local.capturedAt,
        entries,
        secrets: envelope,
      });
      if (file) plan.settings[sourceId] = file;
      if (!syncSecrets && payload) {
        warnings.push(`设置项 ${label} 包含密钥字段：未启用加密同步，公开 JSON 只写入隐藏标记，原值不会上传。`);
      }
      if (syncSecrets && !hasPass && payload) {
        warnings.push(`设置项 ${label} 包含密钥字段，但未提供口令：本次不会加密上传本机密钥原值。`);
      }
    } else if (remoteSrc) {
      plan.settings[sourceId] = remoteSettingToFile(remoteSrc);
      if (remoteSrc.secrets) secretsPreserved = true;
    }
  }

  // Carry explicit deletions across unrelated uploads. Only complete, selected
  // captures can remove a previously observed row/file. Re-adding it cancels the deletion.
  const deletions = {};
  for (const kind of ['configs', 'data', 'settings']) {
    const previous = remote.deletions?.[kind] || {};
    const names = new Set([...Object.keys(previous), ...Object.keys(remote[kind] || {})]);
    for (const name of names) {
      if (kind !== 'settings' && isSelfPluginName(name)) continue;
      const removed = new Set(Array.isArray(previous[name]) ? previous[name].filter((p) => typeof p === 'string') : []);
      const paths = (entry) => kind === 'data'
        ? (entry?.manifest?.files || []).map((f) => f.path)
        : Object.keys(entry?.entries || {});
      for (const p of paths(remote[kind]?.[name])) removed.add(p);
      for (const p of paths(plan[kind][name])) removed.delete(p);
      if (removed.size) (deletions[kind] ??= {})[name] = [...removed].sort();
    }
  }
  if (Object.keys(deletions).length) plan.pluginsFile.deletions = deletions;

  // ---- changes summary ----
  const remotePlugins = remote.plugins || [];
  const planPlugins = plan.pluginsFile.plugins;
  const rpMap = new Map(remotePlugins.map((p) => [p.name, p]));
  const lpMap = new Map(planPlugins.map((p) => [p.name, p]));
  const pluginsAdded = planPlugins.filter((p) => !rpMap.has(p.name)).map((p) => p.name).sort();
  const pluginsRemoved = remotePlugins.filter((p) => !lpMap.has(p.name)).map((p) => p.name).sort();
  const pluginsChanged = [];
  for (const p of planPlugins) {
    const r = rpMap.get(p.name);
    if (!r) continue;
    const norm = (x) => canonicalJson({ version: x.version ?? null, spec: x.spec ?? null, sourceKind: x.sourceKind ?? null, enabled: !!x.enabled });
    if (norm(p) !== norm(r)) pluginsChanged.push(p.name);
  }
  pluginsChanged.sort();

  const configDetails = [];
  const configKeys = Array.from(new Set([...Object.keys(plan.configs), ...Object.keys(remote.configs || {})])).sort();
  let configsChanged = 0;
  for (const name of configKeys) {
    const planCfg = plan.configs[name];
    const remCfg = remote.configs?.[name];
    if (planCfg && !remCfg) configDetails.push({ plugin: name, change: 'added' });
    else if (!planCfg && remCfg) configDetails.push({ plugin: name, change: 'removed' });
    else if (planCfg && remCfg) {
      const sameEntries = canonicalJson(publicEntries(planCfg)) === canonicalJson(publicEntries(remCfg));
      const sameEnv = canonicalJson(planCfg.secrets ?? null) === canonicalJson(remCfg.secrets ?? null);
      if (!sameEntries || !sameEnv) configDetails.push({ plugin: name, change: 'changed' });
    }
  }
  configsChanged = configDetails.length;
  const configsAdded = configDetails.filter((c) => c.change === 'added').map((c) => c.plugin);
  const configsRemoved = configDetails.filter((c) => c.change === 'removed').map((c) => c.plugin);

  const dataDetails = [];
  const dataPlugins = Array.from(new Set([...Object.keys(plan.data), ...Object.keys(remote.data || {})])).sort();
  for (const name of dataPlugins) {
    const planTree = plan.data[name];
    const remTree = remote.data?.[name];
    const planMeta = new Map();
    for (const f of planTree?.manifest?.files || []) planMeta.set(f.path, f);
    const remMeta = new Map(Object.entries(remTree?.filesByPath || {}));
    const planEnv = canonicalJson(planTree?.secretsEnvelope ?? null);
    const remEnv = canonicalJson(remTree?.secretsEnvelope ?? null);
    const paths = Array.from(new Set([...planMeta.keys(), ...remMeta.keys()])).sort();
    for (const p of paths) {
      const pm = planMeta.get(p);
      const rm = remMeta.get(p);
      if (pm && !rm) {
        dataDetails.push({ plugin: name, path: p, change: 'added' });
      } else if (!pm && rm) {
        dataDetails.push({ plugin: name, path: p, change: 'removed' });
      } else if (pm && rm) {
        const normP = canonicalJson({
          size: pm.size, kind: pm.kind, encrypted: !!pm.encrypted, sha256: pm.encrypted ? null : (pm.sha256 ?? null),
        });
        const normR = canonicalJson({
          size: rm.size, kind: rm.kind, encrypted: !!rm.encrypted, sha256: rm.encrypted ? null : (rm.sha256 ?? null),
        });
        let differs = normP !== normR;
        if (!differs && pm.encrypted && planEnv !== remEnv) differs = true;
        if (differs) dataDetails.push({ plugin: name, path: p, change: 'changed' });
      }
    }
    // Envelope-only change (no per-file difference detectable).
    if (planEnv !== remEnv && !dataDetails.some((d) => d.plugin === name)) {
      const encryptedPaths = paths.filter((p) => planMeta.get(p)?.encrypted || remMeta.get(p)?.encrypted);
      for (const p of encryptedPaths) dataDetails.push({ plugin: name, path: p, change: 'changed' });
    }
  }
  const dataFilesAdded = dataDetails.filter((d) => d.change === 'added').length;
  const dataFilesRemoved = dataDetails.filter((d) => d.change === 'removed').length;
  const dataFilesChanged = dataDetails.filter((d) => d.change === 'changed').length;

  const settingDetails = [];
  const settingKeys = Array.from(new Set([...Object.keys(plan.settings || {}), ...Object.keys(remote.settings || {})])).sort();
  for (const sourceId of settingKeys) {
    const planSet = plan.settings?.[sourceId];
    const remSet = remote.settings?.[sourceId];
    const def = getSettingSourceDef(sourceId);
    const labelKey = def?.labelKey ?? planSet?.labelKey ?? remSet?.labelKey ?? null;
    if (planSet && !remSet) settingDetails.push({ source: sourceId, labelKey, change: 'added' });
    else if (!planSet && remSet) settingDetails.push({ source: sourceId, labelKey, change: 'removed' });
    else if (planSet && remSet) {
      const sameEntries = canonicalJson(publicEntries(planSet)) === canonicalJson(publicEntries(remSet));
      const sameEnv = canonicalJson(planSet.secrets ?? null) === canonicalJson(remSet.secrets ?? null);
      if (!sameEntries || !sameEnv) settingDetails.push({ source: sourceId, labelKey, change: 'changed' });
    }
  }
  const settingsAdded = settingDetails.filter((d) => d.change === 'added').map((d) => d.source);
  const settingsRemoved = settingDetails.filter((d) => d.change === 'removed').map((d) => d.source);
  const settingsChanged = settingDetails.filter((d) => d.change === 'changed').map((d) => d.source);

  const changes = {
    pluginsAdded,
    pluginsRemoved,
    pluginsChanged,
    configsAdded,
    configsRemoved,
    configsChanged,
    configDetails,
    settingsAdded,
    settingsRemoved,
    settingsChanged,
    settingDetails,
    dataFilesAdded,
    dataFilesRemoved,
    dataFilesChanged,
    dataDetails,
    secretsPreserved,
    needsPassphrase,
    localSecretsOmitted,
    encryptedLocalSecrets,
    hasChanges: pluginsAdded.length + pluginsRemoved.length + pluginsChanged.length + configsChanged
      + settingsAdded.length + settingsRemoved.length + settingsChanged.length
      + dataFilesAdded + dataFilesRemoved + dataFilesChanged > 0,
  };
  // Ciphertext fingerprints of the envelopes written into this plan (used only to detect
  // remote-side ciphertext changes when /diff has no passphrase or decryption fails).
  const secretEnvHashes = {};
  for (const name of Object.keys(plan.configs || {}).sort()) {
    const fp = envelopeFingerprint(plan.configs[name]?.secrets);
    if (fp) secretEnvHashes[name] = { ...(secretEnvHashes[name] || {}), config: fp };
  }
  for (const name of Object.keys(plan.data || {}).sort()) {
    const fp = envelopeFingerprint(plan.data[name]?.secretsEnvelope);
    if (fp) secretEnvHashes[name] = { ...(secretEnvHashes[name] || {}), data: fp };
  }
  const settingSecretEnvHashes = {};
  for (const sourceId of Object.keys(plan.settings || {}).sort()) {
    const fp = envelopeFingerprint(plan.settings[sourceId]?.secrets);
    if (fp) settingSecretEnvHashes[sourceId] = fp;
  }
  return { plan, changes, warnings, needsPassphrase, secretEnvHashes, settingSecretEnvHashes, skippedAspects };
}

function dataHashesFromTree(tree) {
  if (!tree) return null;
  const out = {};
  for (const meta of tree.manifest?.files || []) {
    if (meta.encrypted) continue;
    if (typeof meta.sha256 === 'string') out[meta.path] = meta.sha256;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function uploadedConfigBaseline(cfg, localCfg, envelopeHash, prev, uploadedSecrets) {
  const entry = { config: cfg ? deepClone(publicEntries(cfg)) : null };
  if (envelopeHash) entry.configSecretsEnvHash = envelopeHash;
  // Preserving a remote envelope must never mark an unuploaded local key as synced.
  if (envelopeHash && !uploadedSecrets) {
    if (envelopeHash === prev?.configSecretsEnvHash) entry.configSecretsTag = prev.configSecretsTag;
  } else if (localCfg?.secretTag) {
    // Even with marker-only sync, remember local edits so a later deletion can't erase them.
    entry.configSecretsTag = localCfg.secretTag;
  }
  return entry;
}

function baselineFromUploadPlan(plan, local, secretEnvHashes = {}, { selected, uploadedSecrets, previousBase = null, skippedAspects = null } = {}) {
  const plugins = {};
  for (const name of plan.pluginsFile.retainedPlugins || []) {
    if (previousBase?.plugins?.[name]) plugins[name] = deepClone(previousBase.plugins[name]);
  }
  for (const p of local.plugins || []) {
    const prev = isPlainObject(previousBase?.plugins?.[p.name]) ? previousBase.plugins[p.name] : null;
    const wantConfig = aspectSelected(selected, p.name, 'config') && !skippedAspects?.configs?.[p.name];
    const wantData = aspectSelected(selected, p.name, 'data') && !skippedAspects?.data?.[p.name];
    const fp = isPlainObject(secretEnvHashes[p.name]) ? secretEnvHashes[p.name] : {};
    const entry = {
      version: typeof p.version === 'string' ? p.version : null,
      spec: p.spec ?? null,
      enabled: !!p.enabled,
    };
    if (wantConfig) {
      const cfg = plan.configs?.[p.name];
      Object.assign(entry, uploadedConfigBaseline(cfg, local.configs[p.name], fp.config, prev, uploadedSecrets));
    } else if (prev) {
      // Unselected aspect was not uploaded: keep its previous baseline instead of marking the remote state as synced.
      if (prev.config !== undefined) entry.config = deepClone(prev.config);
      if (prev.configSecretsEnvHash) entry.configSecretsEnvHash = prev.configSecretsEnvHash;
      if (prev.configSecretsTag !== undefined) entry.configSecretsTag = prev.configSecretsTag;
    }
    if (wantData) {
      entry.data = dataHashesFromTree(plan.data?.[p.name] || null);
      if (typeof fp.data === 'string') entry.dataSecretsEnvHash = fp.data;
    } else if (prev) {
      entry.data = prev.data !== undefined ? deepClone(prev.data) : null;
      if (typeof prev.dataSecretsEnvHash === 'string') entry.dataSecretsEnvHash = prev.dataSecretsEnvHash;
    } else {
      entry.data = null;
    }
    plugins[p.name] = entry;
  }
  return plugins;
}

function baselineSettingsFromUploadPlan(plan, local, secretEnvHashes = {}, { selected, uploadedSecrets, previousSettingsBase = null, skippedAspects = null } = {}) {
  const settings = {};
  for (const sourceId of settingSourceIds(local, { settings: plan.settings || {} })) {
    const wantConfig = aspectSelected(selected, `source:${sourceId}`, 'config') && !skippedAspects?.settings?.[sourceId];
    const prev = isPlainObject(previousSettingsBase?.[sourceId]) ? previousSettingsBase[sourceId] : null;
    if (wantConfig) {
      const cfg = plan.settings?.[sourceId];
      settings[sourceId] = uploadedConfigBaseline(cfg, local.settings[sourceId], secretEnvHashes[sourceId], prev, uploadedSecrets);
    } else if (prev) {
      settings[sourceId] = deepClone(prev);
    }
  }
  return settings;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class ConfigSyncService {
  constructor({
    profileContext, settings, getPluginManager = () => undefined, getConfigEditor = () => undefined,
    saveSettings = null, logger = null, now = () => Date.now(), hostname, pluginActionTimeoutMs = PLUGIN_ACTION_TIMEOUT_MS,
    openDirectory = defaultOpenDirectory,
  }) {
    if (!profileContext || typeof profileContext.name !== 'string' || typeof profileContext.home !== 'string') {
      throw new SyncError('invalid-context', '缺少 DSH profile 上下文。');
    }
    this.profileContext = profileContext;
    this.settings = settings || { ...DEFAULT_SETTINGS };
    this.deps = { getPluginManager, getConfigEditor, saveSettings, logger, now, hostname, openDirectory };
    this.now = now;
    this.profile = profileContext.name;
    this.home = profileContext.home;
    this.ownDataDir = path.join(this.home, SELF_DATA_DIR);
    this.stateDir = path.join(this.ownDataDir, 'state');
    this.storedPassphrase = readStoredPassphrase(this.stateDir);
    // Legacy pre-target state file; target-scoped state lives in state/targets/<id>/last.json.
    try { fs.rmSync(path.join(this.stateDir, 'last.json'), { force: true }); } catch { /* best effort */ }
    this.mutex = new Mutex();
    this.pluginMutex = new Mutex();
    this.timedOutPluginAction = null;
    this.pluginActionLogs = new Map();
    this.pluginActionTimeoutMs = typeof pluginActionTimeoutMs === 'number' && pluginActionTimeoutMs > 0
      ? pluginActionTimeoutMs
      : PLUGIN_ACTION_TIMEOUT_MS;
  }

  /**
   * Bound how long the request waits for the DSH plugin manager. If the call times out,
   * keep plugin actions blocked until its underlying promise settles so a second pnpm
   * operation cannot overlap a task that may still be changing node_modules.
   */
  async runPluginManagerAction(action, plugin, requestId, fn) {
    const timeoutMs = this.pluginActionTimeoutMs;
    let timer;
    let timedOut = false;
    const operationToken = {};
    const operation = Promise.resolve().then(fn);
    operation.then(
      () => {
        if (timedOut && this.timedOutPluginAction?.token === operationToken) this.timedOutPluginAction = null;
      },
      () => {
        if (timedOut && this.timedOutPluginAction?.token === operationToken) this.timedOutPluginAction = null;
      },
    );
    try {
      return await Promise.race([
        operation,
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            timedOut = true;
            this.timedOutPluginAction = { token: operationToken, action, plugin };
            const minutes = Math.max(1, Math.round(timeoutMs / 60000));
            reject(new SyncError(
              'action-timeout',
              `插件管理器执行 ${plugin} 的 ${action} 超过 ${minutes} 分钟未返回。`,
              { action, plugin, requestId: requestId || null },
              504,
            ));
          }, timeoutMs);
        }),
      ]);
    } catch (err) {
      if (timedOut && action === 'install' && requestId) {
        void this.cancelPluginInstall({ requestId }).catch(() => {});
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async runWithPluginLogs(requestId, pluginManager, fn) {
    const collector = createPluginLogCollector(pluginManager, requestId);
    if (requestId) this.pluginActionLogs.set(requestId, collector);
    try {
      const value = await fn();
      return { value, collector };
    } finally {
      if (requestId) this.pluginActionLogs.delete(requestId);
      collector.dispose();
    }
  }

  actionLog(body = {}) {
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
    if (!requestId || !REQUEST_ID_RE.test(requestId)) {
      throw new SyncError('invalid-request', '缺少有效的安装请求标识。');
    }
    const collector = this.pluginActionLogs.get(requestId);
    return { requestId, details: collector ? collector.liveDetails() : null };
  }

  /** Ask the DSH plugin manager to abort an in-flight install (never takes the sync/plugin lock). */
  async cancelPluginInstall(body = {}) {
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
    if (!requestId || !REQUEST_ID_RE.test(requestId)) {
      throw new SyncError('invalid-request', '缺少有效的安装请求标识。');
    }
    const pm = this.pluginManager();
    if (!pm || typeof pm.cancelInstall !== 'function') {
      throw new SyncError('plugin-manager-unavailable', '插件管理器不支持取消安装。');
    }
    try {
      const res = await pm.cancelInstall(requestId);
      return { requestId, status: res && typeof res.status === 'string' ? res.status : 'not-running' };
    } catch (err) {
      throw new SyncError('cancel-failed', errorMessageOf(err));
    }
  }

  pluginManager() {
    return typeof this.deps.getPluginManager === 'function' ? this.deps.getPluginManager() : this.deps.getPluginManager;
  }

  configEditor() {
    return typeof this.deps.getConfigEditor === 'function' ? this.deps.getConfigEditor() : this.deps.getConfigEditor;
  }

  log(level, message) {
    const logger = this.deps.logger;
    if (!logger) return;
    try {
      if (typeof logger[level] === 'function') logger[level](`[dsh-config-sync] ${message}`);
    } catch { /* logging must never break requests */ }
  }

  targetId() {
    const { gitUrl, branch, subdir } = this.settings;
    return shortHash(canonicalJson([gitUrl, branch, subdir, this.profile]), 12);
  }

  targetStateDir() {
    return path.join(this.stateDir, 'targets', this.targetId());
  }

  workdir() {
    // Never use the user-supplied cacheDir itself: cache maintenance (re-clone on remote change) deletes
    // this directory. Each sync target needs an independent checkout.
    const base = this.settings.cacheDir
      ? path.join(path.resolve(this.settings.cacheDir), 'dsh-config-sync')
      : path.join(this.ownDataDir, 'repo');
    return path.join(base, `repo-${this.targetId()}`);
  }

  /** Remove a plugin-managed Git cache workdir only (basename must be repo-<hex>). Never touches other paths. */
  removeManagedWorkdir(dir) {
    if (typeof dir !== 'string' || dir === '') return;
    const resolved = path.resolve(dir);
    if (!/^repo-[0-9a-f]{8,64}$/.test(path.basename(resolved))) return;
    try { fs.rmSync(resolved, { recursive: true, force: true }); } catch { /* best effort */ }
  }

  /** Remove stale target-scoped state after the sync target changes (id is a short hex hash). */
  removeTargetStateDir(id) {
    if (typeof id !== 'string' || !/^[0-9a-f]{8,64}$/.test(id)) return;
    try { fs.rmSync(path.join(this.stateDir, 'targets', id), { recursive: true, force: true }); } catch { /* best effort */ }
  }

  cacheDirInfo() {
    const workdir = this.workdir();
    let exists = false;
    try { exists = fs.statSync(workdir).isDirectory(); } catch { exists = false; }
    return { path: workdir, parent: path.dirname(workdir), exists };
  }

  /** Open the plugin-managed cache parent directory (contains repo-<hash>) in the OS file manager. */
  async openCacheDir() {
    const info = this.cacheDirInfo();
    try {
      fs.mkdirSync(info.parent, { recursive: true });
    } catch (err) {
      const code = err && err.code ? err.code : 'unknown';
      throw new SyncError('open-cache-dir-failed', `无法打开缓存目录：${info.parent}（${code}）。`);
    }
    const opener = this.deps.openDirectory;
    if (typeof opener !== 'function') {
      throw new SyncError('open-cache-dir-failed', '当前环境无法打开目录。');
    }
    await opener(info.parent);
    return info;
  }

  remoteProfileDir() {
    return profileDirInRepo(this.workdir(), this.settings.subdir, this.profile);
  }

  device() {
    return ensureDevice(this.stateDir, { hostname: this.deps.hostname });
  }

  async captureLocal() {
    const pluginManager = this.pluginManager();
    if (!pluginManager) throw new SyncError('plugin-manager-unavailable', 'DSH 插件管理器当前不可用。');
    const configEditor = this.configEditor();
    if (!configEditor || typeof configEditor.configuration !== 'function') {
      throw new SyncError('config-editor-unavailable', 'DSH 配置编辑器当前不可用，无法读取本机配置。');
    }
    const local = await captureLocalSnapshot({
      pluginManager,
      configEditor,
      profileContext: this.profileContext,
      settings: this.settings,
      device: this.device(),
      now: this.now,
    });
    const key = ensureComparisonKey(this.stateDir);
    local.tagSecrets = (payload) => createHmac('sha256', key).update(canonicalJson(payload)).digest('hex');
    for (const cfg of [...Object.values(local.configs), ...Object.values(local.settings)]) {
      const payload = localConfigSecretPayload(cfg?.entries);
      if (payload) cfg.secretTag = local.tagSecrets(payload);
    }
    return local;
  }

  readRemote() {
    if (hasPendingUpload(this.workdir())) return deepClone(EMPTY_REMOTE);
    return readProfileTree(this.remoteProfileDir());
  }

  readBaselineState() {
    return readBaseline(this.stateDir);
  }

  profileBaseOf(baseline) {
    return getProfileBaseline(baseline, this.profile) ?? { plugins: {} };
  }

  saveProfileBase(baseline, baseProfile) {
    baseline.profiles[this.profile] = { ...baseProfile, updatedAt: nowIso(this.now) };
    writeBaseline(this.stateDir, baseline);
  }

  recordLast(patch) {
    const last = readLast(this.targetStateDir());
    writeLast(this.targetStateDir(), { ...last, ...patch });
  }

  currentSettings() {
    return normalizeSettings(this.settings, { home: this.home, profileDir: this.profileContext.dir });
  }

  // ----- status -----

  async status() {
    return this.buildStatus();
  }

  async buildStatus() {
    const settings = { ...this.settings };
    const device = this.device();
    const local = await this.captureLocal();
    const remote = this.readRemote();
    const baseline = this.readBaselineState();
    const profileBase = getProfileBaseline(baseline, this.profile);
    const comparison = comparePlugins({
      local,
      remote,
      baselineProfile: profileBase,
      encryptionEnabled: !!settings.syncSecrets,
    });
    const rows = comparison.rows.map((row) => {
      let dataDir = null;
      try {
        const dir = resolvePluginDataDir(this.home, row.name, this.ownDataDir);
        if (dir) dataDir = { exists: true, path: dir };
      } catch { dataDir = null; }
      return { ...row, dataDir };
    });
    const sources = compareSettingSources({ local, remote, baselineProfile: profileBase });
    const last = readLast(this.targetStateDir());
    const workdir = this.workdir();
    const cloned = isGitRepo(workdir);
    let head = null;
    if (!hasPendingUpload(workdir)) {
      try { head = await currentHead(workdir); } catch { head = null; }
    }
    const git = {
      cloned,
      head,
      remoteHead: last.remoteHead ?? null,
      branch: settings.branch,
      subdir: settings.subdir,
      lastRefreshAt: last.lastRefreshAt ?? null,
      lastUploadAt: last.lastUploadAt ?? null,
      error: last.error ?? null,
    };
    const remoteMeta = {
      loaded: remote.exists,
      capturedAt: remote.capturedAt ?? null,
      device: remote.device ?? null,
      head: last.remoteHead ?? null,
      pluginCount: (remote.plugins || []).length,
    };
    return {
      settings,
      profile: { name: this.profile },
      device: { id: device.id, name: device.name },
      cache: this.cacheDirInfo(),
      git,
      baseline: {
        exists: !!profileBase,
        updatedAt: profileBase?.updatedAt ?? null,
        plugins: profileBase ? Object.keys(profileBase.plugins || {}).length : 0,
      },
      secretSync: { enabled: !!settings.syncSecrets },
      remote: remoteMeta,
      rows,
      sources,
      summary: comparison.summary,
      localOnlyCount: comparison.summary.localPathOnly,
      selections: readSelections(this.stateDir, this.profile),
    };
  }

  gitOptions(settings) {
    if (typeof settings.gitUrl !== 'string' || settings.gitUrl.trim() === '') {
      throw new SyncError('invalid-settings', '请先在设置中填写 Git 仓库地址。');
    }
    return {
      workdir: this.workdir(), remoteUrl: settings.gitUrl, branch: settings.branch,
      subdir: settings.subdir, profileName: this.profile, sshKeyPath: settings.sshKeyPath, timeoutMs: 60_000,
    };
  }

  // ----- refresh -----

  async refresh() {
    return this.mutex.run(async () => {
      const settings = this.currentSettings();
      try {
        const res = await syncFromRemote(this.gitOptions(settings));
        this.recordLast({
          lastRefreshAt: nowIso(this.now),
          remoteHead: res.remoteHead ?? null,
          error: null,
          branch: settings.branch,
        });
        return {
          status: await this.buildStatus(),
          refresh: { head: res.head ?? null, remoteHead: res.remoteHead ?? null, cloned: !!res.cloned, branch: settings.branch },
        };
      } catch (err) {
        const e = toSyncError(err);
        this.recordLast({
          error: { code: e.code, message: e.message },
          failedAt: nowIso(this.now),
        });
        this.log('warn', `refresh failed: ${e.code}`);
        throw e;
      }
    });
  }

  // ----- upload -----

  /** Per-plugin choices shown in the upload dialog (local config/data sizes for opt-in selection). */
  uploadChoicesFrom(local, remote) {
    const out = [];
    // This plugin's own config/data are never synced (even if present in a hand-crafted snapshot).
  const localPlugins = [...(local.plugins || [])]
    .filter((p) => p && typeof p.name === 'string' && !isSelfPluginName(p.name))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const p of localPlugins) {
      const localCfg = local.configs?.[p.name] || null;
      const localData = local.data?.[p.name] || null;
      const remoteCfg = remote.configs?.[p.name] || null;
      const remoteData = remote.data?.[p.name] || null;
      const configEntries = Object.keys(localCfg?.entries || {}).length;
      const dataFiles = Object.keys(localData?.files || {}).length;
      const secretFiles = Object.keys(localData?.secretFiles || {}).length;
      const remoteConfigEntries = Object.keys(remoteCfg?.entries || {}).length;
      const remoteDataFiles = Array.isArray(remoteData?.manifest?.files) ? remoteData.manifest.files.length : 0;
      if (configEntries + dataFiles + secretFiles + remoteConfigEntries + remoteDataFiles === 0) continue;
      out.push({
        key: p.name, name: p.name, kind: 'plugin', configEntries, dataFiles, secretFiles, remoteConfigEntries, remoteDataFiles,
      });
    }
    for (const sourceId of settingSourceIds(local, remote)) {
      const def = getSettingSourceDef(sourceId);
      const localSrc = settingLocalSource(local, sourceId);
      const remoteSrc = settingRemoteSource(remote, sourceId);
      const configEntries = Object.keys(localSrc?.entries || {}).length;
      const remoteConfigEntries = Object.keys(remoteSrc?.entries || {}).length;
      if (configEntries + remoteConfigEntries === 0) continue;
      out.push({
        key: `source:${sourceId}`,
        name: sourceId,
        kind: 'source',
        labelKey: def?.labelKey ?? remoteSrc?.labelKey ?? null,
        helpKey: def?.helpKey ?? null,
        requiresRestart: !!(def?.requiresRestart ?? remoteSrc?.requiresRestart),
        configEntries,
        dataFiles: 0,
        secretFiles: 0,
        remoteConfigEntries,
        remoteDataFiles: 0,
      });
    }
    return out;
  }

  async previewUpload(body = {}) {
    return this.mutex.run(async () => {
      const settings = this.currentSettings();
      const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
      const cached = body.cached === true;
      let remoteHead;
      if (cached) {
        if (hasPendingUpload(this.workdir())) {
          throw new SyncError('remote-not-loaded', '上次上传未完成，请重新预览。', undefined, 409);
        }
        remoteHead = await currentHead(this.workdir());
        if (body.expectedHead !== undefined && body.expectedHead !== remoteHead) {
          throw new SyncError('remote-changed', '缓存已更新，请重新预览。', undefined, 409);
        }
      } else {
        const res = await syncFromRemote(this.gitOptions(settings));
        remoteHead = res.remoteHead ?? null;
        this.recordLast({
          lastRefreshAt: nowIso(this.now),
          remoteHead,
          error: null,
        });
      }
      const local = await this.captureLocal();
      const remote = this.readRemote();
      const built = buildUploadPlan({
        local, remote, selected: body.selected, passphrase, settings, now: this.now,
      });
      return {
        expectedHead: remoteHead,
        expectedLocalStamp: uploadStamp(local, settings, body.selected, passphrase, remoteHead),
        changes: built.changes,
        warnings: built.warnings,
        needsPassphrase: built.needsPassphrase,
        choices: this.uploadChoicesFrom(local, remote),
      };
    });
  }

  async upload(body = {}) {
    return this.mutex.run(async () => {
      const settings = this.currentSettings();
      const expectedHead = body.expectedHead ?? null;
      const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
      const gitOpts = this.gitOptions(settings);
      try {
        const initial = await syncFromRemote(gitOpts);
        const actualHead = initial.remoteHead ?? null;
        if (actualHead !== expectedHead) {
          throw new SyncError('remote-changed', '远程分支在你预览之后已发生变化，请重新预览再上传。', {
            expectedHead, actualHead,
          }, 409);
        }
        this.recordLast({ remoteHead: actualHead, lastRefreshAt: nowIso(this.now), error: null });
        const local = await this.captureLocal();
        if (body.expectedLocalStamp !== uploadStamp(local, settings, body.selected, passphrase, actualHead)) {
          throw new SyncError('preview-stale', '本机内容或上传选项已变化，请重新预览再上传。', undefined, 409);
        }
        const remote = this.readRemote();
        const built = buildUploadPlan({
          local, remote, selected: body.selected, passphrase, settings, now: this.now,
        });
        const device = this.device();
        const message = `chore(dsh-sync): upload ${this.profile} from ${device.name} at ${nowIso(this.now)}`;
        const result = await commitAndPush({
          ...gitOpts,
          expectedHead: actualHead,
          message,
          applyChanges: (profileDir) => writeProfileTree(profileDir, built.plan),
        });
        const baseline = this.readBaselineState();
        const previousBase = this.profileBaseOf(baseline);
        baseline.profiles[this.profile] = {
          plugins: baselineFromUploadPlan(built.plan, local, built.secretEnvHashes, {
            selected: body.selected,
            previousBase,
            uploadedSecrets: settings.syncSecrets && !!passphrase,
            skippedAspects: built.skippedAspects,
          }),
          settings: baselineSettingsFromUploadPlan(built.plan, local, built.settingSecretEnvHashes, {
            selected: body.selected,
            previousSettingsBase: previousBase?.settings ?? null,
            uploadedSecrets: settings.syncSecrets && !!passphrase,
            skippedAspects: built.skippedAspects,
          }),
          updatedAt: nowIso(this.now),
        };
        writeBaseline(this.stateDir, baseline);
        this.recordLast({
          lastRefreshAt: nowIso(this.now),
          lastUploadAt: nowIso(this.now),
          remoteHead: result.head ?? actualHead,
          error: null,
        });
        const summary = {
          noChanges: !!result.noChanges,
          head: result.head ?? actualHead,
          commit: result.commit ?? result.head ?? actualHead,
          branch: settings.branch,
          changes: built.changes,
          warnings: built.warnings,
        };
        return {
          ...summary,
          upload: summary,
          baselineUpdated: true,
          status: await this.buildStatus(),
        };
      } catch (err) {
        const e = toSyncError(err);
        // A stale preview is reported to the dialog. Both HEAD checks include
        // actualHead, whereas a rejected push must remain visible as a Git error.
        if (e.code === 'remote-changed' && e.details?.actualHead !== undefined) {
          this.recordLast({ remoteHead: e.details.actualHead, lastRefreshAt: nowIso(this.now), error: null });
        } else if (e.code !== 'preview-stale') {
          this.recordLast({ error: { code: e.code, message: e.message }, failedAt: nowIso(this.now) });
        }
        throw e;
      }
    });
  }

  // ----- diff -----

  async diffSettingSource(body = {}) {
    const sourceId = body.source;
    const settings = { ...this.settings };
    const local = await this.captureLocal();
    const remote = this.readRemote();
    const baseline = this.readBaselineState();
    const profileBase = getProfileBaseline(baseline, this.profile);
    const def = getSettingSourceDef(sourceId);
    const remoteCfg = settingRemoteSource(remote, sourceId);
    const localCfg = local.settings?.[sourceId] ?? null;
    const baseEntry = isPlainObject(profileBase?.settings?.[sourceId]) ? profileBase.settings[sourceId] : null;
    const cfgState = configStateFor({
      baseEntry, deleted: deletionPaths(remote, 'settings', sourceId),
      localConfig: settingLocalSource(local, sourceId),
      remoteConfig: remoteCfg,
      baseEntries: baseEntry?.config ?? null,
      baselineKnown: baseEntry?.config !== undefined,
    });
    const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
    let remoteCfgSecrets = null;
    let cfgPassphraseError = null;
    if (remoteCfg?.secrets) {
      if (passphrase !== '') {
        try {
          const payload = decryptEnvelope(remoteCfg.secrets, passphrase, settingsAad(sourceId));
          if (isPlainObject(payload)) remoteCfgSecrets = payload;
          else cfgPassphraseError = 'bad-passphrase';
        } catch (err) {
          if (err && (err.code === 'bad-passphrase' || err.code === 'passphrase-required')) cfgPassphraseError = 'bad-passphrase';
          else throw err;
        }
      }
    }
    const localCfgSecrets = localConfigSecretPayload(localCfg?.entries);
    const cfgSecretsComparable = !remoteCfg?.secrets
      || (passphrase !== '' && !cfgPassphraseError && remoteCfgSecrets !== null);
    // Local UI only: expose plaintext secret values for display/editing. Git snapshots,
    // logs, uploads and secret envelopes keep using masked effective values.
    const attachConfigSecretValues = (entries) => entries.map(entry => ({
      ...entry,
      secretValues: {
        local: localCfgSecrets?.[entry.rowId] || {},
        remote: remoteCfgSecrets ? (remoteCfgSecrets[entry.rowId] || {}) : null,
      },
    }));
    const cfgDiff = diffConfigs({
      localConfig: settingLocalSource(local, sourceId),
      remoteConfig: remoteCfg,
      baseConfig: baseEntry?.config ?? null,
      baselineKnown: baseEntry?.config !== undefined, deleted: deletionPaths(remote, 'settings', sourceId),
      localSecrets: cfgSecretsComparable ? (localCfgSecrets || {}) : null,
      remoteSecrets: cfgSecretsComparable ? (remoteCfgSecrets || {}) : null,
    });
    const cfgEnvFp = envelopeFingerprint(remoteCfg?.secrets);
    const baseCfgFp = typeof baseEntry?.configSecretsEnvHash === 'string' ? baseEntry.configSecretsEnvHash : null;
    let secretsCompare;
    if (remoteCfg?.secrets) {
      if (passphrase === '') {
        secretsCompare = { state: 'needs-passphrase', paths: [] };
      } else if (cfgPassphraseError) {
        secretsCompare = { state: 'bad-passphrase', paths: [], error: cfgPassphraseError };
      } else {
        const ls = localCfgSecrets || {};
        const rs = remoteCfgSecrets || {};
        const same = canonicalJson(ls) === canonicalJson(rs);
        const paths = [];
        if (!same) {
          const rowIds = Array.from(new Set([...Object.keys(ls), ...Object.keys(rs)])).sort();
          for (const rowId of rowIds) {
            for (const d of diffJson(ls[rowId], rs[rowId])) paths.push(`${rowId}${d.path || '/'}`);
          }
        }
        secretsCompare = { state: same ? 'equal' : 'different', paths };
      }
    } else if (localCfgSecrets) {
      secretsCompare = { state: 'local-only', paths: [] };
    } else {
      secretsCompare = { state: 'none', paths: [] };
    }
    const fp12 = (fp) => (typeof fp === 'string' && fp !== '' ? fp.slice(0, 12) : null);
    secretsCompare.remoteEncrypted = !!remoteCfg?.secrets;
    secretsCompare.remoteFingerprint = fp12(cfgEnvFp);
    secretsCompare.baseFingerprint = fp12(baseCfgFp);
    secretsCompare.fingerprintMatchesBase = cfgEnvFp && baseCfgFp ? cfgEnvFp === baseCfgFp : null;
    const kind = def?.kind ?? remoteCfg?.kind ?? 'settings';
    const labelKey = def?.labelKey ?? remoteCfg?.labelKey ?? null;
    const config = {
      ...cfgState,
      baselineKnown: cfgDiff.baselineKnown,
      entries: attachConfigSecretValues(cfgDiff.entries),
      unsyncable: cfgDiff.unsyncable,
      secretPaths: cfgDiff.secretPaths,
      remoteSecretsEncrypted: !!remoteCfg?.secrets,
      secretsCompare,
      basePresent: !!baseEntry?.config,
      sourceId,
      sourceKind: kind,
      labelKey,
      helpKey: def?.helpKey ?? null,
      requiresRestart: !!(def?.requiresRestart ?? remoteCfg?.requiresRestart),
    };
    const list = {
      name: sourceId,
      sourceId,
      source: true,
      kind,
      labelKey,
      helpKey: def?.helpKey ?? null,
      requiresRestart: !!(def?.requiresRestart ?? remoteCfg?.requiresRestart),
      local: localCfg ? { entries: Object.keys(localCfg.entries || {}).length } : null,
      remote: remoteCfg ? { entries: Object.keys(remoteCfg.entries || {}).length } : null,
      config: cfgState,
    };
    const stamp = { ...settingStamp(sourceId, local, remote), baseline: configStamp(baseEntry) };
    return { source: sourceId, diff: { list, config, data: null, stamp } };
  }

  async diff(body = {}) {
    if (typeof body.source === 'string' && body.source !== '') return this.diffSettingSource(body);
    const plugin = body.plugin;
    if (typeof plugin !== 'string' || plugin === '') throw new SyncError('invalid-request', '缺少 plugin 参数。');
    const settings = { ...this.settings };
    const local = await this.captureLocal();
    const remote = this.readRemote();
    const baseline = this.readBaselineState();
    const profileBase = getProfileBaseline(baseline, this.profile);
    const encryptionEnabled = !!settings.syncSecrets;
    const comparison = comparePlugins({ local, remote, baselineProfile: profileBase, encryptionEnabled });
    const row = comparison.rows.find((r) => r.name === plugin);
    if (!row) throw new SyncError('unknown-plugin', `未找到插件：${plugin}`);
    const baseEntry = profileBase?.plugins?.[plugin] ?? null;

    // Config diff (public sanitized values only). Secret value comparison needs the passphrase;
    // decryption failures are reported in-band and never abort the whole diff.
    const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
    const localCfg = local.configs?.[plugin] ?? null;
    const remoteCfg = remote.configs?.[plugin] ?? null;
    const baseCfg = baseEntry?.config ?? null;
    let remoteCfgSecrets = null;
    let cfgPassphraseError = null;
    if (remoteCfg?.secrets) {
      if (passphrase !== '') {
        try {
          const payload = decryptEnvelope(remoteCfg.secrets, passphrase, configAad(plugin));
          if (isPlainObject(payload)) remoteCfgSecrets = payload;
          else cfgPassphraseError = 'bad-passphrase';
        } catch (err) {
          if (err && (err.code === 'bad-passphrase' || err.code === 'passphrase-required')) cfgPassphraseError = 'bad-passphrase';
          else throw err;
        }
      }
    }
    const localCfgSecrets = localConfigSecretPayload(localCfg?.entries);
    const cfgSecretsComparable = !remoteCfg?.secrets
      || (passphrase !== '' && !cfgPassphraseError && remoteCfgSecrets !== null);
    // Local UI only: expose plaintext secret values for display/editing. Git snapshots,
    // logs, uploads and secret envelopes keep using masked effective values.
    const attachConfigSecretValues = (entries) => entries.map(entry => ({
      ...entry,
      secretValues: {
        local: localCfgSecrets?.[entry.rowId] || {},
        remote: remoteCfgSecrets ? (remoteCfgSecrets[entry.rowId] || {}) : null,
      },
    }));
    const cfgDiff = diffConfigs({
      localConfig: localCfg,
      remoteConfig: remoteCfg,
      baseConfig: baseCfg,
      baselineKnown: baseEntry?.config !== undefined, deleted: deletionPaths(remote, 'configs', plugin),
      localSecrets: cfgSecretsComparable ? (localCfgSecrets || {}) : null,
      remoteSecrets: cfgSecretsComparable ? (remoteCfgSecrets || {}) : null,
    });
    const cfgState = configStateFor({
      baseEntry, deleted: deletionPaths(remote, 'configs', plugin),
      localConfig: localCfg,
      remoteConfig: remoteCfg,
      baseEntries: baseCfg,
      baselineKnown: baseEntry?.config !== undefined,
      localVersion: row.local?.version ?? null,
      remoteVersion: row.remote?.version ?? null,
      resolution: baseEntry?.configResolution ?? null,
    });
    const cfgEnvFp = envelopeFingerprint(remoteCfg?.secrets);
    const baseCfgFp = typeof baseEntry?.configSecretsEnvHash === 'string' ? baseEntry.configSecretsEnvHash : null;
    let secretsCompare;
    if (remoteCfg?.secrets) {
      if (passphrase === '') {
        secretsCompare = { state: 'needs-passphrase', paths: [] };
      } else if (cfgPassphraseError) {
        secretsCompare = { state: 'bad-passphrase', paths: [], error: cfgPassphraseError };
      } else {
        const ls = localCfgSecrets || {};
        const rs = remoteCfgSecrets || {};
        const same = canonicalJson(ls) === canonicalJson(rs);
        const paths = [];
        if (!same) {
          const rowIds = Array.from(new Set([...Object.keys(ls), ...Object.keys(rs)])).sort();
          for (const rowId of rowIds) {
            for (const d of diffJson(ls[rowId], rs[rowId])) paths.push(`${rowId}${d.path || '/'}`);
          }
        }
        secretsCompare = { state: same ? 'equal' : 'different', paths };
      }
    } else if (localCfgSecrets) {
      secretsCompare = { state: 'local-only', paths: [] };
    } else {
      secretsCompare = { state: 'none', paths: [] };
    }
    const fp12 = (fp) => (typeof fp === 'string' && fp !== '' ? fp.slice(0, 12) : null);
    secretsCompare.remoteEncrypted = !!remoteCfg?.secrets;
    secretsCompare.remoteFingerprint = fp12(cfgEnvFp);
    secretsCompare.baseFingerprint = fp12(baseCfgFp);
    secretsCompare.fingerprintMatchesBase = cfgEnvFp && baseCfgFp ? cfgEnvFp === baseCfgFp : null;
    const config = {
      ...cfgState,
      baselineKnown: cfgDiff.baselineKnown,
      entries: attachConfigSecretValues(cfgDiff.entries),
      unsyncable: cfgDiff.unsyncable,
      secretPaths: cfgDiff.secretPaths,
      remoteSecretsEncrypted: !!remoteCfg?.secrets,
      secretsCompare,
      basePresent: !!baseCfg,
      localModuleName: localCfg?.plugin ?? null,
    };

    // Data diff: decrypt remote secret hashes only when a passphrase is supplied (never expose content).
    // A wrong passphrase or corrupted envelope degrades to ciphertext-fingerprint comparison instead of failing.
    let decryptedSecrets = null;
    let dataPassphraseError = null;
    const remoteData = remote.data?.[plugin] ?? null;
    const localData = local.data?.[plugin] ?? null;
    const remoteDataFp = envelopeFingerprint(remoteData?.secretsEnvelope);
    const baseDataFp = typeof baseEntry?.dataSecretsEnvHash === 'string' ? baseEntry.dataSecretsEnvHash : null;
    if (remoteData?.secretsEnvelope && passphrase !== '') {
      try {
        const payload = decryptEnvelope(remoteData.secretsEnvelope, passphrase, dataAad(plugin));
        if (isPlainObject(payload)) {
          decryptedSecrets = {};
          for (const [rel, item] of Object.entries(payload)) {
            if (!isSafeRelPath(rel) || !isPlainObject(item)) continue;
            const buf = Buffer.from(String(item.contentBase64 ?? ''), 'base64');
            decryptedSecrets[rel] = { sha256: sha256Bytes(buf), size: buf.length };
          }
        } else {
          dataPassphraseError = 'bad-passphrase';
        }
      } catch (err) {
        if (err && (err.code === 'bad-passphrase' || err.code === 'passphrase-required')) dataPassphraseError = 'bad-passphrase';
        else throw err;
      }
    }
    const dataState = dataStateFor({
      deleted: deletionPaths(remote, 'data', plugin),
      localData, remoteData, baseData: baseEntry?.data ?? null, encryptionEnabled, decryptedSecrets,
    });
    const files = [];
    for (const rel of Object.keys(dataState.files).sort()) {
      const info = dataState.files[rel];
      const lm = info.local;
      const rm = info.remote;
      const localSecret = !!(lm && lm.secret);
      const remoteEncrypted = !!(rm && rm.encrypted);
      const secret = localSecret || remoteEncrypted;
      const localPublic = !localSecret && localData?.files?.[rel] ? localData.files[rel] : null;
      const remotePublicMeta = !remoteEncrypted ? remoteData?.filesByPath?.[rel] : null;
      const localTextAvail = localPublic && localPublic.kind === 'text' && localPublic.size <= DATA_LIMITS.maxDiffTextBytes;
      const remoteTextAvail = remotePublicMeta && remotePublicMeta.kind === 'text' && remotePublicMeta.size <= DATA_LIMITS.maxDiffTextBytes;
      let textLocal;
      let textRemote;
      let lineDiffArr;
      let large = false;
      if (!secret) {
        if (localPublic && localPublic.size > DATA_LIMITS.maxDiffTextBytes) large = true;
        if (remotePublicMeta && remotePublicMeta.size > DATA_LIMITS.maxDiffTextBytes) large = true;
        if (localTextAvail && Buffer.isBuffer(localPublic.content)) textLocal = localPublic.content.toString('utf8');
        if (remoteTextAvail && remotePublicMeta) {
          const blob = readRemoteDataBlob(remoteData, rel);
          if (blob) textRemote = blob.toString('utf8');
          else large = true;
        }
        if (!large && (textLocal !== undefined || textRemote !== undefined)
          && localPublic?.kind !== 'binary' && remotePublicMeta?.kind !== 'binary') {
          lineDiffArr = lineDiff(textLocal ?? '', textRemote ?? '');
        }
      }
      const kind = remotePublicMeta?.kind ?? localPublic?.kind ?? (secret ? 'binary' : (lm?.kind ?? rm?.kind ?? 'binary'));
      const binary = kind === 'binary' || secret;
      const canMerge = !secret && kind === 'text' && !large;
      files.push({
        path: rel,
        status: info.status,
        kind,
        binary,
        secret,
        locked: !!(rm && rm.encrypted && rm.locked),
        canMerge,
        large,
        localMeta: lm ? {
          size: lm.size, kind: lm.kind, secret: localSecret, sha256: localSecret ? undefined : lm.sha256,
        } : null,
        remoteMeta: rm ? {
          size: rm.size, kind: rm.kind, encrypted: remoteEncrypted, locked: !!rm.locked,
          sha256: remoteEncrypted ? undefined : rm.sha256,
        } : null,
        ...(textLocal !== undefined ? { textLocal } : {}),
        ...(textRemote !== undefined ? { textRemote } : {}),
        ...(lineDiffArr ? { lineDiff: lineDiffArr } : {}),
      });
    }
    const data = {
      ...dataState,
      files,
      localSecretsOmitted: Object.keys(localData?.secretFiles || {}).length,
      remoteSecretsEncrypted: !!remoteData?.secretsEnvelope,
      passphraseError: dataPassphraseError,
      remoteSecretsFingerprint: fp12(remoteDataFp),
      baseSecretsFingerprint: fp12(baseDataFp),
      secretsFingerprintMatchesBase: remoteDataFp && baseDataFp ? remoteDataFp === baseDataFp : null,
    };
    return {
      plugin,
      diff: {
        list: row,
        config,
        data,
        stamp: {
          baseline: configStamp(baseEntry),
          local: localPluginStamp(local, plugin, encryptionEnabled),
          remote: remotePluginStamp(remote, plugin),
        },
      },
    };
  }

  // ----- batch apply -----

  async applySelected(body = {}) {
    return this.mutex.run(async () => {
      const settings = { ...this.settings };
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length > 300) throw new SyncError('invalid-request', '一次应用的条目过多。');
      const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
      const initialRemote = this.readRemote();
      const requiresRemote = items.some((item) => {
        if (!isPlainObject(item)) return false;
        if (typeof item.source === 'string' && item.source !== '') return true;
        return typeof item.plugin === 'string' && !isSelfPluginName(item.plugin);
      });
      if (requiresRemote && !initialRemote.exists) {
        throw new SyncError('remote-not-loaded', '尚未加载远程快照，请先刷新远程后再执行应用操作。', undefined, 409);
      }
      const outcomes = [];
      let sharedLocal = null;
      const baseline = this.readBaselineState();
      const baseProfile = this.profileBaseOf(baseline);
      let baselineDirty = false;

      for (const item of items) {
        if (isPlainObject(item) && typeof item.source === 'string' && item.source !== '') {
          const sourceId = item.source;
          const outcome = { source: sourceId, config: null };
          let local;
          let remote;
          try {
            local = sharedLocal || (sharedLocal = await this.captureLocal());
            remote = initialRemote;
          } catch (err) {
            outcome.error = errorToWire(err);
            outcomes.push(outcome);
            continue;
          }
          if (item.config && item.config.selected) {
            const baseEntry = isPlainObject(baseProfile.settings?.[sourceId]) ? baseProfile.settings[sourceId] : null;
            const cfgState = configStateFor({
              baseEntry, deleted: deletionPaths(remote, 'settings', sourceId),
              localConfig: settingLocalSource(local, sourceId),
              remoteConfig: settingRemoteSource(remote, sourceId),
              baseEntries: baseEntry?.config ?? null,
              baselineKnown: baseEntry?.config !== undefined,
            });
            if (cfgState.state === 'remote-changed') {
              try {
                const res = await applySettingSource({
                  sourceId,
                  configEditor: this.configEditor(),
                  dshHome: this.home,
                  ownDataDir: this.ownDataDir,
                  localSnapshot: local,
                  remoteSnapshot: remote,
                  baselineProfile: baseProfile,
                  mode: 'merge', fieldChoices: {},
                  allowLocalOverwrite: false,
                  passphrase,
                  now: this.now,
                });
                if (res && res.ok === false) {
                  outcome.config = { status: 'error', error: res.error || { code: 'apply-config-failed', message: '应用设置失败' } };
                } else {
                  if (res.baselineUpdated) baselineDirty = true;
                  outcome.config = {
                    status: 'applied', mode: res.mode, appliedEntries: res.appliedEntries,
                    warnings: res.warnings, requiresRestart: !!res.requiresRestart,
                    ...(res.backupDir ? { backupDir: res.backupDir } : {}),
                  };
                }
              } catch (err) {
                outcome.config = err.code === 'unresolved-merge'
                  ? { status: 'skipped', reason: 'unresolved-conflict', state: 'conflict' }
                  : { status: 'error', error: errorToWire(err) };
              }
            } else if (cfgState.state === 'conflict') {
              outcome.config = { status: 'skipped', reason: 'unresolved-conflict', state: cfgState.state };
            } else {
              outcome.config = { status: 'skipped', reason: cfgState.state };
            }
          }
          outcomes.push(outcome);
          continue;
        }
        if (!isPlainObject(item) || typeof item.plugin !== 'string') continue;
        const plugin = item.plugin;
        if (isSelfPluginName(plugin)) {
          outcomes.push({
            plugin,
            config: null,
            data: null,
            error: { code: 'plugin-excluded', message: '本插件的配置和数据不允许同步。' },
          });
          continue;
        }
        const outcome = { plugin, config: null, data: null };
        let local;
        let remote;
        try {
          local = sharedLocal || (sharedLocal = await this.captureLocal());
          remote = initialRemote;
        } catch (err) {
          outcome.error = errorToWire(err);
          outcomes.push(outcome);
          continue;
        }
        const localPlugin = (local.plugins || []).find((p) => p.name === plugin) ?? null;
        const remotePlugin = (remote.plugins || []).find((p) => p.name === plugin) ?? null;
        const baseEntry = baseProfile.plugins[plugin] ?? null;

        if (!remotePlugin) {
          // Remote snapshot does not list this plugin (e.g. another device uploaded a full plugin list
          // without it). Its absence in remote must never be treated as "delete local config/data".
          if (item.config && item.config.selected) outcome.config = { status: 'skipped', reason: 'not-in-remote' };
          if (item.data && item.data.selected) outcome.data = { status: 'skipped', reason: 'not-in-remote' };
          outcomes.push(outcome);
          continue;
        }

        if (item.config && item.config.selected) {
          const cfgState = configStateFor({
            baseEntry, deleted: deletionPaths(remote, 'configs', plugin),
            localConfig: local.configs?.[plugin] ?? null,
            remoteConfig: remote.configs?.[plugin] ?? null,
            baseEntries: baseEntry?.config ?? null,
            baselineKnown: baseEntry?.config !== undefined,
            localVersion: localPlugin?.version ?? null,
            remoteVersion: remotePlugin?.version ?? null,
            resolution: baseEntry?.configResolution ?? null,
          });
          if (cfgState.state === 'remote-changed') {
            try {
              const res = await applyConfig({
                configEditor: this.configEditor(),
                localSnapshot: local,
                remoteSnapshot: remote,
                baselineProfile: baseProfile,
                plugin,
                mode: 'merge', fieldChoices: {},
                allowVersionMismatch: false,
                allowLocalOverwrite: false,
                passphrase,
              });
              if (res && res.ok === false) {
                outcome.config = { status: 'error', error: res.error || { code: 'apply-config-failed', message: '应用配置失败' } };
              } else {
                if (res.baselineUpdated) baselineDirty = true;
                outcome.config = { status: 'applied', mode: res.mode, appliedEntries: res.appliedEntries, warnings: res.warnings };
              }
            } catch (err) {
              outcome.config = err.code === 'unresolved-merge'
                ? { status: 'skipped', reason: 'unresolved-conflict', state: 'conflict' }
                : { status: 'error', error: errorToWire(err) };
            }
          } else if (cfgState.state === 'conflict' || cfgState.state === 'version-conflict') {
            outcome.config = { status: 'skipped', reason: 'unresolved-conflict', state: cfgState.state };
          } else {
            outcome.config = { status: 'skipped', reason: cfgState.state };
          }
        }

        if (item.data && item.data.selected) {
          const dState = dataStateFor({
            deleted: deletionPaths(remote, 'data', plugin),
            localData: local.data?.[plugin] ?? null,
            remoteData: remote.data?.[plugin] ?? null,
            baseData: baseEntry?.data ?? null,
            encryptionEnabled: !!settings.syncSecrets,
            decryptedSecrets: null,
          });
          if (dState.state === 'conflict') {
            outcome.data = { status: 'skipped', reason: 'unresolved-conflict', state: 'conflict' };
          } else if (['remote-changed', 'diverged', 'needs-passphrase'].includes(dState.state)) {
            try {
              const res = await applyData({
                dshHome: this.home,
                ownDataDir: this.ownDataDir,
                remoteSnapshot: remote,
                localSnapshot: local,
                baselineProfile: baseProfile,
                plugin,
                fileChoices: item.data.fileChoices || {},
                passphrase,
                syncSecrets: !!settings.syncSecrets,
                now: this.now,
              });
              if (res.baselineUpdated) baselineDirty = true;
              outcome.data = {
                status: 'applied', written: res.written, deleted: res.deleted, skipped: res.skipped,
                backupDir: res.backupDir, warnings: res.warnings,
              };
            } catch (err) {
              const e = toSyncError(err);
              if (e.code === 'conflict-unresolved') outcome.data = { status: 'skipped', reason: 'unresolved-conflict', state: dState.state };
              else outcome.data = { status: 'error', error: errorToWire(e) };
            }
          } else {
            outcome.data = { status: 'skipped', reason: dState.state };
          }
        }
        outcomes.push(outcome);
      }
      if (baselineDirty) this.saveProfileBase(baseline, baseProfile);
      return { results: outcomes, status: await this.buildStatus() };
    });
  }

  // ----- single actions -----

  /** Reject a diff-dialog apply when local or remote changed since the diff was rendered. */
  verifyDiffStamp(body, { plugin, local, remote }) {
    const stamp = isPlainObject(body.expectedStamp) ? body.expectedStamp : null;
    if (!stamp) return;
    const expectedLocal = typeof stamp.local === 'string' ? stamp.local : null;
    const expectedRemote = typeof stamp.remote === 'string' ? stamp.remote : null;
    if (!expectedLocal && !expectedRemote && !stamp.baseline) return;
    const sourceId = typeof body.source === 'string' && body.source !== '' ? body.source : '';
    const current = sourceId
      ? settingStamp(sourceId, local, remote)
      : {
        local: localPluginStamp(local, plugin, !!this.settings.syncSecrets),
        remote: remotePluginStamp(remote, plugin),
      };
    if (stamp.baseline && !['apply-data', 'resolve-data'].includes(body.action)) {
      const base = getProfileBaseline(this.readBaselineState(), this.profile);
      const entry = sourceId ? base?.settings?.[sourceId] : base?.plugins?.[plugin];
      if (stamp.baseline !== configStamp(entry)) throw new SyncError('diff-stale', '配置基线已变化，请重新查看差异。', undefined, 409);
    }
    if ((expectedLocal && current.local !== expectedLocal) || (expectedRemote && current.remote !== expectedRemote)) {
      throw new SyncError('diff-stale', '查看差异后本机或远程的配置/数据已发生变化，请重新打开差异后再应用。', { expected: stamp, current }, 409);
    }
  }

  async performAction(body = {}) {
    const action = body.action;
    if (action === 'cancel-install') return this.cancelPluginInstall(body);
    const isPluginManagerAction = PLUGIN_MANAGER_ACTIONS.has(action)
      || (action === 'resolve-version' && body.decision === 'upgrade-apply');
    const lock = isPluginManagerAction ? this.pluginMutex : this.mutex;
    return lock.run(async () => {
      if (isPluginManagerAction && this.timedOutPluginAction) {
        const stuck = this.timedOutPluginAction;
        throw new SyncError(
          'plugin-action-pending',
          `上一次 ${stuck.action} 操作（${stuck.plugin}）仍未结束，插件管理器操作暂不可启动。`,
          { action: stuck.action, plugin: stuck.plugin },
          409,
        );
      }
      const plugin = typeof body.plugin === 'string' ? body.plugin : '';
      const approvedBuilds = Array.isArray(body.approvedBuilds)
        ? body.approvedBuilds.filter((x) => typeof x === 'string')
        : undefined;
      const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
      const settings = { ...this.settings };
      const pluginManager = this.pluginManager();
      let compared;
      if (['apply-config', 'resolve-config', 'apply-data', 'resolve-data', 'resolve-version'].includes(action)) {
        const selfGuarded = typeof body.source !== 'string' && isSelfPluginName(plugin) && action !== 'resolve-version';
        const remote = this.readRemote();
        if (!selfGuarded && !remote.exists) {
          throw new SyncError('remote-not-loaded', '尚未加载远程快照，请先刷新远程后再执行应用操作。', undefined, 409);
        }
        compared = { local: await this.captureLocal(), remote };
        this.verifyDiffStamp(body, { plugin, ...compared });
      }

      switch (action) {
        case 'install': {
          if (!plugin) throw new SyncError('invalid-request', '缺少 plugin 参数。');
          const remote = this.readRemote();
          const remoteRec = (remote.plugins || []).find((p) => p.name === plugin);
          if (!remoteRec) throw new SyncError('not-in-remote', '远程快照中没有该插件，无法安装。');
          const requestId = safeRequestId(body.requestId);
          const { value: result, collector } = await this.runWithPluginLogs(requestId, pluginManager,
            () => this.runPluginManagerAction('install', plugin, requestId,
              () => installPlugin({ pluginManager, plugin, remote: remoteRec, approvedBuilds, requestId })));
          if (result.pending) {
            return { pending: true, pendingBuilds: result.pendingBuilds, action, plugin, requestId, status: await this.buildStatus() };
          }
          result.details = collector.snapshot(result);
          if (result.cancelled) throw new SyncError('cancelled', result.message || '操作已取消。');
          if (!result.ok) {
            if (result.error?.code === 'already-installed' && typeof pluginManager?.listBundles === 'function') {
              let listed = true;
              try {
                const bundles = await pluginManager.listBundles();
                listed = Array.isArray(bundles)
                  && bundles.some((b) => b && b.name === plugin && b.installed === true && b.availability === 'profile');
              } catch { /* keep the original refusal if the listing cannot be read */ }
              if (!listed) {
                throw new SyncError(
                  'plugin-state-inconsistent',
                  `${plugin} 在本机 profile 中记录了依赖，但插件包缺失或未加载（可能是上一次安装/卸载被中断后回滚未完成）。请完全退出 DSH 后重新打开，或运行 "dsh plugin install" 修复 profile 后再试。`,
                  { result, plugin },
                  409,
                );
              }
            }
            throw new SyncError(result.error?.code || 'install-failed', result.message || '安装失败。', { result });
          }
          const baseline = this.readBaselineState();
          const baseProfile = this.profileBaseOf(baseline);
          const base = ensureBasePlugin(baseProfile, plugin);
          base.version = remoteRec.version ?? null;
          base.spec = remoteRec.spec ?? null;
          base.enabled = !!remoteRec.enabled;
          this.saveProfileBase(baseline, baseProfile);
          return { ...result, action, plugin, status: await this.buildStatus() };
        }
        case 'remove': {
          if (!plugin) throw new SyncError('invalid-request', '缺少 plugin 参数。');
          if (plugin === SELF_PACKAGE || plugin === SELF_DATA_DIR) throw new SyncError('not-removable', '不能卸载本插件。');
          const removeData = body.deleteData === true;
          const local = await this.captureLocal();
          const localPlugin = (local.plugins || []).find((p) => p.name === plugin);
          if (!localPlugin) throw new SyncError('not-installed', '本机未安装该插件。');
          if (localPlugin.removable === false) throw new SyncError('not-removable', '该插件不可卸载（受管理或为本地路径插件）。');
          const result = await this.runPluginManagerAction('remove', plugin, '', () => removePlugin({ pluginManager, plugin }));
          if (result.pending) {
            return { pending: true, pendingBuilds: result.pendingBuilds, action, plugin, status: await this.buildStatus() };
          }
          if (result.cancelled) throw new SyncError('cancelled', result.message || '操作已取消。');
          if (!result.ok) throw new SyncError(result.error?.code || 'remove-failed', result.message || '卸载失败。', { result });
          const baseline = this.readBaselineState();
          const profileBase = getProfileBaseline(baseline, this.profile);
          if (profileBase && profileBase.plugins && Object.prototype.hasOwnProperty.call(profileBase.plugins, plugin)) {
            delete profileBase.plugins[plugin];
            this.saveProfileBase(baseline, profileBase);
          }
          let dataCleanup = null;
          let warning = null;
          if (removeData) {
            try {
              const cleanup = removePluginDataDir(this.home, plugin, this.ownDataDir);
              dataCleanup = { requested: true, ...cleanup };
            } catch (err) {
              const reason = errorMessageOf(err);
              dataCleanup = { requested: true, removed: false, path: null, error: reason };
              warning = `插件已卸载，但删除本机数据目录失败：${reason}`;
            }
          }
          const baseMessage = result.message || '操作已完成。';
          let message = baseMessage;
          if (dataCleanup?.removed) message = `${baseMessage}已删除本机数据目录。`;
          else if (dataCleanup?.error) message = `${baseMessage}${warning}`;
          const status = await this.buildStatus();
          return {
            ...result,
            ...(message !== baseMessage ? { message } : {}),
            action,
            plugin,
            ...(dataCleanup ? { dataCleanup } : {}),
            ...(warning ? { warning } : {}),
            status,
          };
        }
        case 'upgrade': {
          if (!plugin) throw new SyncError('invalid-request', '缺少 plugin 参数。');
          const local = await this.captureLocal();
          const remote = this.readRemote();
          const localPlugin = (local.plugins || []).find((p) => p.name === plugin);
          const remoteRec = (remote.plugins || []).find((p) => p.name === plugin);
          if (!localPlugin || !remoteRec) throw new SyncError('not-installed', '本机或远程缺少该插件，无法升级。');
          if (compareVersions(localPlugin.version, remoteRec.version) !== 'remote-newer') {
            throw new SyncError('not-upgradable', '远程版本并不比本机新（或版本无法比较），不会执行降级/升级。');
          }
          const updateKind = local.bundlesByName?.[plugin]?.update ?? null;
          const requestId = safeRequestId(body.requestId);
          const { value: result, collector } = await this.runWithPluginLogs(requestId, pluginManager,
            () => this.runPluginManagerAction('upgrade', plugin, requestId,
              () => upgradePlugin({ pluginManager, plugin, updateKind, remote: remoteRec, approvedBuilds, requestId })));
          if (result.pending) {
            return { pending: true, pendingBuilds: result.pendingBuilds, action, plugin, status: await this.buildStatus() };
          }
          result.details = collector.snapshot(result);
          if (result.cancelled) throw new SyncError('cancelled', result.message || '操作已取消。');
          if (!result.ok) throw new SyncError(result.error?.code || 'upgrade-failed', result.message || '升级失败。', { result });
          const baseline = this.readBaselineState();
          const baseProfile = this.profileBaseOf(baseline);
          const base = ensureBasePlugin(baseProfile, plugin);
          base.version = remoteRec.version ?? null;
          base.spec = remoteRec.spec ?? null;
          this.saveProfileBase(baseline, baseProfile);
          return { ...result, action, plugin, status: await this.buildStatus() };
        }
        case 'set-enabled': {
          if (!plugin) throw new SyncError('invalid-request', '缺少 plugin 参数。');
          const remote = this.readRemote();
          const remoteRec = (remote.plugins || []).find((p) => p.name === plugin);
          if (!remoteRec) throw new SyncError('not-in-remote', '远程快照中没有该插件。');
          const result = await this.runPluginManagerAction('set-enabled', plugin, '',
            () => setPluginEnabled({ pluginManager, plugin, enabled: !!remoteRec.enabled }));
          if (result.pending) {
            return { pending: true, pendingBuilds: result.pendingBuilds, action, plugin, status: await this.buildStatus() };
          }
          if (result.cancelled) throw new SyncError('cancelled', result.message || '操作已取消。');
          if (!result.ok) throw new SyncError(result.error?.code || 'enable-failed', result.message || '启用/停用失败。', { result });
          const baseline = this.readBaselineState();
          const baseProfile = this.profileBaseOf(baseline);
          const base = ensureBasePlugin(baseProfile, plugin);
          base.enabled = !!remoteRec.enabled;
          this.saveProfileBase(baseline, baseProfile);
          return { ...result, action, plugin, status: await this.buildStatus() };
        }
        case 'apply-config': {
          const { local, remote } = compared;
          const baseline = this.readBaselineState();
          const baseProfile = this.profileBaseOf(baseline);
          if (typeof body.source === 'string' && body.source !== '') {
            const sourceId = body.source;
            const res = await applySettingSource({
              sourceId,
              configEditor: this.configEditor(),
              dshHome: this.home,
              ownDataDir: this.ownDataDir,
              localSnapshot: local,
              remoteSnapshot: remote,
              baselineProfile: baseProfile,
              mode: body.mode === 'merge' ? 'merge' : 'remote',
              fieldChoices: body.fieldChoices || {},
              fieldOverrides: body.fieldOverrides || {},
              allowLocalOverwrite: body.allowLocalOverwrite === true,
              passphrase,
              now: this.now,
            });
            throwIfApplyFailed(res);
            if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
            return { ...res, action, source: sourceId, status: await this.buildStatus() };
          }
          if (isSelfPluginName(plugin)) {
            throw new SyncError('plugin-excluded', '本插件的配置不允许同步。');
          }
          const res = await applyConfig({
            configEditor: this.configEditor(),
            localSnapshot: local,
            remoteSnapshot: remote,
            baselineProfile: baseProfile,
            plugin,
            mode: body.mode === 'merge' ? 'merge' : 'remote',
            fieldChoices: body.fieldChoices || {},
            fieldOverrides: body.fieldOverrides || {},
            allowVersionMismatch: body.allowVersionMismatch === true,
            allowLocalOverwrite: body.allowLocalOverwrite === true,
            passphrase,
          });
          throwIfApplyFailed(res);
          if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
          return { ...res, action, plugin, status: await this.buildStatus() };
        }
        case 'resolve-config': {
          const decision = body.decision;
          const { local, remote } = compared;
          const baseline = this.readBaselineState();
          const baseProfile = this.profileBaseOf(baseline);
          if (typeof body.source === 'string' && body.source !== '') {
            const sourceId = body.source;
            if (decision === 'local') {
              const res = keepLocalSetting({ localSnapshot: local, remoteSnapshot: remote, baselineProfile: baseProfile, sourceId });
              this.saveProfileBase(baseline, baseProfile);
              return { ...res, action, source: sourceId, decision: 'local', status: await this.buildStatus() };
            }
            if (decision === 'remote' || decision === 'use-remote-version' || decision === 'merge') {
              const res = await applySettingSource({
                sourceId,
                configEditor: this.configEditor(),
                dshHome: this.home,
                ownDataDir: this.ownDataDir,
                localSnapshot: local,
                remoteSnapshot: remote,
                baselineProfile: baseProfile,
                mode: decision === 'merge' ? 'merge' : 'remote',
                fieldChoices: body.fieldChoices || {},
                fieldOverrides: body.fieldOverrides || {},
                allowLocalOverwrite: true,
                passphrase,
                now: this.now,
              });
              throwIfApplyFailed(res);
              if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
              return { ...res, action, source: sourceId, decision, status: await this.buildStatus() };
            }
            throw new SyncError('invalid-decision', `未知的配置处理方式：${String(decision)}`);
          }
          if (isSelfPluginName(plugin)) {
            throw new SyncError('plugin-excluded', '本插件的配置不允许同步。');
          }
          if (decision === 'local') {
            const res = keepLocalConfig({ local, remote, baselineProfile: baseProfile, plugin });
            this.saveProfileBase(baseline, baseProfile);
            return { ...res, action, plugin, decision: 'local', status: await this.buildStatus() };
          }
          if (decision === 'remote' || decision === 'use-remote-version' || decision === 'merge') {
            const res = await applyConfig({
              configEditor: this.configEditor(),
              localSnapshot: local,
              remoteSnapshot: remote,
              baselineProfile: baseProfile,
              plugin,
              mode: decision === 'merge' ? 'merge' : 'remote',
              fieldChoices: body.fieldChoices || {},
              fieldOverrides: body.fieldOverrides || {},
              allowVersionMismatch: true,
              allowLocalOverwrite: true,
              passphrase,
            });
            throwIfApplyFailed(res);
            if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
            return { ...res, action, plugin, decision, status: await this.buildStatus() };
          }
          throw new SyncError('invalid-decision', `未知的配置处理方式：${String(decision)}`);
        }
        case 'apply-data':
        case 'resolve-data': {
          if (isSelfPluginName(plugin)) {
            throw new SyncError('plugin-excluded', '本插件的数据不允许同步。');
          }
          const { local, remote } = compared;
          const baseline = this.readBaselineState();
          const baseProfile = this.profileBaseOf(baseline);
          const res = await applyData({
            dshHome: this.home,
            ownDataDir: this.ownDataDir,
            remoteSnapshot: remote,
            localSnapshot: local,
            baselineProfile: baseProfile,
            plugin,
            fileChoices: body.fileChoices || {},
            passphrase,
            syncSecrets: !!settings.syncSecrets,
            now: this.now,
          });
          if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
          return { ...res, action, plugin, status: await this.buildStatus() };
        }
        case 'resolve-version': {
          return await this.resolveVersion(body, { plugin, approvedBuilds, passphrase, pluginManager, ...compared });
        }
        default:
          throw new SyncError('unknown-action', `未知操作：${String(action)}`);
      }
    });
  }

  async resolveVersion(body, { plugin, approvedBuilds, passphrase, pluginManager, local, remote }) {
    if (!plugin) throw new SyncError('invalid-request', '缺少 plugin 参数。');
    if (isSelfPluginName(plugin)) throw new SyncError('plugin-excluded', '本插件的配置和数据不允许同步。');
    const decision = body.decision;
    let baseline = this.readBaselineState();
    let baseProfile = this.profileBaseOf(baseline);
    const localPlugin = (local.plugins || []).find((p) => p.name === plugin);
    const remoteRec = (remote.plugins || []).find((p) => p.name === plugin);
    if (!localPlugin || !remoteRec) throw new SyncError('not-installed', '本机或远程缺少该插件，无法处理版本冲突。');
    const versionMismatch = versionsDiffer(localPlugin.version, remoteRec.version);

    if (decision === 'skip') {
      return { ok: true, action: 'resolve-version', plugin, decision: 'skip', skipped: true, status: await this.buildStatus() };
    }
    if (decision === 'keep-local') {
      const res = keepLocalConfig({ local, remote, baselineProfile: baseProfile, plugin });
      this.saveProfileBase(baseline, baseProfile);
      return { ...res, action: 'resolve-version', plugin, decision, status: await this.buildStatus() };
    }
    if (decision === 'use-remote' || decision === 'merge') {
      const res = await applyConfig({
        configEditor: this.configEditor(),
        localSnapshot: local,
        remoteSnapshot: remote,
        baselineProfile: baseProfile,
        plugin,
        mode: decision === 'merge' ? 'merge' : 'remote',
        fieldChoices: body.fieldChoices || {},
        fieldOverrides: body.fieldOverrides || {},
        allowVersionMismatch: true,
        allowLocalOverwrite: true,
        passphrase,
      });
      throwIfApplyFailed(res);
      if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
      return { ...res, action: 'resolve-version', plugin, decision, status: await this.buildStatus() };
    }
    if (decision === 'upgrade-apply') {
      if (!versionMismatch) throw new SyncError('no-version-conflict', '本机与远程版本一致，无需升级。');
      if (compareVersions(localPlugin.version, remoteRec.version) !== 'remote-newer') {
        throw new SyncError('not-upgradable', '远程版本并不比本机新（或版本无法比较），无法升级并应用。');
      }
      const updateKind = local.bundlesByName?.[plugin]?.update ?? null;
      const up = await this.runPluginManagerAction('upgrade', plugin, '',
        () => upgradePlugin({ pluginManager, plugin, updateKind, remote: remoteRec, approvedBuilds }));
      if (up.pending) {
        return { pending: true, pendingBuilds: up.pendingBuilds, action: 'resolve-version', plugin, decision, status: await this.buildStatus() };
      }
      if (up.cancelled) throw new SyncError('cancelled', up.message || '操作已取消。');
      if (!up.ok) throw new SyncError(up.error?.code || 'upgrade-failed', up.message || '升级失败，未应用远程配置。', { result: up });
      // Record the upgrade immediately so a later config failure does not hide it.
      baseline = this.readBaselineState();
      baseProfile = this.profileBaseOf(baseline);
      const base = ensureBasePlugin(baseProfile, plugin);
      base.version = remoteRec.version ?? null;
      base.spec = remoteRec.spec ?? null;
      this.saveProfileBase(baseline, baseProfile);
      // Re-capture after upgrade; the plugin's own row version should now match remote.
      local = await this.captureLocal();
      remote = this.readRemote();
      baseline = this.readBaselineState();
      baseProfile = this.profileBaseOf(baseline);
      try {
        const res = await applyConfig({
          configEditor: this.configEditor(),
          localSnapshot: local,
          remoteSnapshot: remote,
          baselineProfile: baseProfile,
          plugin,
          mode: 'remote',
          allowVersionMismatch: true,
          allowLocalOverwrite: true,
          passphrase,
        });
        throwIfApplyFailed(res);
        if (res.baselineUpdated) this.saveProfileBase(baseline, baseProfile);
        return {
          ...res, action: 'resolve-version', plugin, decision, upgrade: up,
          status: await this.buildStatus(),
        };
      } catch (err) {
        const e = toSyncError(err);
        const wrapped = new SyncError(e.code, `升级已成功，但应用远程配置失败：${e.message}`, {
          ...(isPlainObject(e.details) ? e.details : {}), upgradeApplied: true, upgrade: up,
        }, e.status);
        throw wrapped;
      }
    }
    throw new SyncError('invalid-decision', `未知的版本冲突处理方式：${String(decision)}`);
  }

  // ----- persisted checkbox selections -----

  async passphraseAction(body = {}) {
    const action = body.action;
    if (action === 'get') return { passphrase: this.storedPassphrase || '' };
    if (action === 'set') {
      const value = typeof body.passphrase === 'string' ? body.passphrase : '';
      this.storedPassphrase = writeStoredPassphrase(this.stateDir, value);
      return { passphraseSet: !!this.storedPassphrase };
    }
    if (action === 'clear') {
      this.storedPassphrase = writeStoredPassphrase(this.stateDir, '');
      return { passphraseSet: false };
    }
    throw new SyncError('invalid-request', 'action 只能是 get、set 或 clear。');
  }

  async saveSelections(body = {}) {
    const scope = body.scope;
    if (scope !== 'apply' && scope !== 'upload') {
      throw new SyncError('invalid-request', 'scope 只能是 apply 或 upload。');
    }
    if (!isPlainObject(body.selections)) {
      throw new SyncError('invalid-request', '缺少 selections。');
    }
    // Persisting tiny local checkbox state must never block (or be blocked) by slow Git/apply operations.
    const saved = writeSelections(this.stateDir, this.profile, scope, body.selections);
    return { scope, selections: saved };
  }

  // ----- settings -----

  async saveSettings(body = {}) {
    return this.mutex.run(() => this.updateSettings(body));
  }

  async updateSettings(body) {
    const rawSettings = isPlainObject(body.settings) ? body.settings : null;
    if (!rawSettings) throw new SyncError('invalid-request', '缺少 settings。');
    const merged = { ...this.settings };
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (Object.prototype.hasOwnProperty.call(rawSettings, key)) merged[key] = rawSettings[key];
    }
    const next = normalizeSettings(merged, { home: this.home, profileDir: this.profileContext.dir });
    if (typeof this.deps.saveSettings !== 'function') {
      throw new SyncError('settings-unavailable', '当前环境无法保存插件设置。');
    }
    const targetChanged = ['gitUrl', 'branch', 'subdir', 'cacheDir']
      .some((key) => (this.settings[key] ?? '') !== (next[key] ?? ''));
    const prevWorkdir = this.workdir();
    const prevTargetId = this.targetId();
    await this.deps.saveSettings(next);
    this.settings = next;
    if (targetChanged) {
      // A different repository/branch/subdir/cache is a different sync target: the old baseline and
      // any cached remote checkout no longer apply and must not stay usable until the next refresh.
      const baseline = this.readBaselineState();
      if (isPlainObject(baseline.profiles) && Object.prototype.hasOwnProperty.call(baseline.profiles, this.profile)) {
        delete baseline.profiles[this.profile];
        writeBaseline(this.stateDir, baseline);
      }
      this.removeManagedWorkdir(prevWorkdir);
      this.removeManagedWorkdir(this.workdir());
      if (prevTargetId !== this.targetId()) this.removeTargetStateDir(prevTargetId);
      this.recordLast({ remoteHead: null, lastRefreshAt: null, error: null });
    }
    return await this.buildStatus();
  }
}

export function createService(deps) {
  return new ConfigSyncService(deps);
}
