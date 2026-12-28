// Plugin-manager actions, config apply/merge and data apply with backups + baseline updates.
import fs from 'node:fs';
import path from 'node:path';
import {
  SyncError, isPlainObject, deepClone, sortKeysDeep, randomId, sha256Bytes, isSafeRelPath,
  resolveInside, nowIso,
} from './util.js';
import { DATA_LIMITS } from './constants.js';
import {
  decryptEnvelope, configAad, dataAad, collectSecretMarkers, sanitizeConfig, isSecretMarker, envelopeFingerprint,
} from './secrets.js';
import {
  publicEntries, deletionPaths, configStateFor, dataStateFor, hashEntries, versionsDiffer, baseEntries,
} from './compare.js';
import { diffJson, getAtPointer, setAtPointer, deleteAtPointer } from './diff.js';
import {
  resolvePluginDataDir, primaryDataDir,
} from './snapshot.js';
import { readRemoteDataBlob, ensureBasePlugin } from './store.js';
import { safeName } from './util.js';

// ---------------------------------------------------------------------------
// Plugin manager wrappers
// ---------------------------------------------------------------------------

export function summarizeChange(result) {
  if (!isPlainObject(result)) {
    return {
      ok: false,
      pending: false,
      application: 'failed',
      stage: 'unknown',
      target: null,
      error: { code: 'no-result', message: '插件管理器没有返回结果' },
      warnings: [],
      pendingBuilds: [],
    };
  }
  const pendingBuilds = Array.isArray(result.pendingBuilds) ? result.pendingBuilds.filter((x) => typeof x === 'string') : [];
  const application = typeof result.application === 'string' ? result.application : 'failed';
  const ok = application === 'applied' || application === 'restart-required' || application === 'overridden';
  const pending = !ok && pendingBuilds.length > 0;
  const cancelled = application === 'cancelled' || result.cancelled === true;
  const registries = Array.isArray(result.registries)
    ? result.registries.map((r) => (typeof r === 'string' ? r : '')).filter(Boolean)
    : [];
  const pr = isPlainObject(result.packageResult) ? result.packageResult : null;
  const packageResult = pr ? {
    exitCode: typeof pr.exitCode === 'number' ? pr.exitCode : null,
    timedOut: pr.timedOut === true,
    truncated: pr.truncated === true,
    logPath: typeof pr.logPath === 'string' ? pr.logPath : null,
    output: typeof pr.output === 'string' ? pr.output : '',
  } : null;
  const summary = {
    ok,
    pending,
    cancelled,
    application,
    stage: result.stage ?? null,
    target: result.target ?? null,
    enabled: result.enabled,
    version: result.version,
    bundle: result.bundle,
    warnings: Array.isArray(result.warnings) ? result.warnings : [],
    error: result.error ?? null,
    pendingBuilds,
    registries,
    ...(packageResult ? { packageResult } : {}),
    ...(typeof result.failedAt === 'string' && result.failedAt !== '' ? { failedAt: result.failedAt } : {}),
  };
  if (application === 'overridden') {
    summary.warnings = [...summary.warnings, '该变更被更高层配置覆盖，未生效。'];
  }
  if (application === 'restart-required') {
    summary.restartRequired = true;
  }
  let errMsg = null;
  if (result.error && typeof result.error === 'object') {
    if (typeof result.error.message === 'string' && result.error.message !== '') {
      errMsg = tailMessage(result.error.message);
    } else if (typeof result.error.diagnostic === 'string' && result.error.diagnostic !== '') {
      errMsg = diagnosticSummary(result.error.diagnostic);
    }
  }
  summary.message = cancelled
    ? '操作已取消。'
    : ok
      ? (application === 'restart-required'
        ? '操作已保存，需要重启 DSH 后生效。'
        : application === 'overridden'
          ? '操作已保存，但当前被更高层配置覆盖。'
          : '操作已完成。')
      : pending
        ? '需要批准构建脚本后才能继续。'
        : (errMsg || '插件管理器操作失败。');
  return summary;
}

/** Keep the actionable pnpm/DSH line in the toast; the full output stays in execution details. */
function diagnosticSummary(text, max = 700) {
  const lines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const index = lines.findIndex((line) => /ERR_PNPM_|EPERM|ENOENT|EACCES|No matching version|incompatible/i.test(line));
  const chosen = index >= 0 ? lines.slice(index, index + 3) : lines.slice(-3);
  const joined = tailMessage(chosen.join('\n'), max);
  return joined || '插件管理器操作失败。';
}

/** pnpm failures can be hundreds of lines; keep the tail where the actual error (e.g. EPERM) appears. */
function tailMessage(text, max = 1500) {
  if (typeof text !== 'string' || text.length <= max) return text;
  return `…${text.slice(text.length - max)}`;
}

function errorMessage(err) {
  if (err instanceof Error) return err.message;
  if (isPlainObject(err) && typeof err.message === 'string') return err.message;
  return String(err);
}

function assertPluginManager(pluginManager) {
  if (!pluginManager) throw new SyncError('plugin-manager-unavailable', 'DSH 插件管理器当前不可用。');
  return pluginManager;
}

function assertInstallSpec(spec) {
  if (typeof spec !== 'string' || spec.trim() === '' || spec.startsWith('-')) {
    throw new SyncError('invalid-spec', '安装 spec 非法，无法安装该插件。');
  }
}

export async function installPlugin({ pluginManager, name, plugin: pluginAlias, remote, approvedBuilds, requestId }) {
  const plugin = name ?? pluginAlias;
  if (!plugin) throw new SyncError('invalid-request', '缺少插件名。');
  const pm = assertPluginManager(pluginManager);
  if (typeof pm.installBundle !== 'function') throw new SyncError('plugin-manager-unavailable', '插件管理器不支持 installBundle。');
  let spec;
  if (remote?.sourceKind === 'git') {
    spec = remote.spec;
  } else if (typeof remote?.version === 'string' && remote.version !== '') {
    spec = `${plugin}@${remote.version}`;
  } else {
    spec = remote?.spec || plugin;
  }
  assertInstallSpec(spec);
  const safeRequestId = typeof requestId === 'string' && /^[A-Za-z0-9-]{8,80}$/.test(requestId) ? requestId : randomId();
  const options = { requestId: safeRequestId, saveExact: true };
  if (typeof remote?.version === 'string' && remote.version !== '') {
    options.expected = { name: plugin, version: remote.version };
  }
  if (Array.isArray(approvedBuilds) && approvedBuilds.length > 0) options.approvedBuilds = approvedBuilds;
  let result;
  try {
    result = await pm.installBundle(spec, options);
  } catch (err) {
    throw new SyncError('install-failed', errorMessage(err), { stage: 'install', target: plugin });
  }
  return { ...summarizeChange(result), spec, requestId: safeRequestId };
}

export async function removePlugin({ pluginManager, name, plugin: pluginAlias }) {
  const plugin = name ?? pluginAlias;
  if (!plugin) throw new SyncError('invalid-request', '缺少插件名。');
  const pm = assertPluginManager(pluginManager);
  if (typeof pm.removeBundle !== 'function') throw new SyncError('plugin-manager-unavailable', '插件管理器不支持 removeBundle。');
  let result;
  try {
    result = await pm.removeBundle(plugin);
  } catch (err) {
    throw new SyncError('remove-failed', errorMessage(err), { stage: 'remove', target: plugin });
  }
  return summarizeChange(result);
}

export async function setPluginEnabled({ pluginManager, name, plugin: pluginAlias, enabled }) {
  const plugin = name ?? pluginAlias;
  if (!plugin) throw new SyncError('invalid-request', '缺少插件名。');
  const pm = assertPluginManager(pluginManager);
  if (typeof pm.setBundleEnabled !== 'function') throw new SyncError('plugin-manager-unavailable', '插件管理器不支持 setBundleEnabled。');
  let result;
  try {
    result = await pm.setBundleEnabled(plugin, !!enabled);
  } catch (err) {
    throw new SyncError('enable-failed', errorMessage(err), { stage: 'enable', target: plugin });
  }
  return summarizeChange(result);
}

export const setEnabledPlugin = setPluginEnabled;

export function hasPinnedCommit(spec) {
  if (typeof spec !== 'string') return false;
  if (/^[0-9a-f]{40}$/i.test(spec.trim())) return true;
  return /(?:#|@|\/)([0-9a-f]{40})(?:$|[?#])/i.test(spec);
}

export async function upgradePlugin({ pluginManager, name, plugin: pluginAlias, localBundle, updateKind: updateKindAlias, remote, approvedBuilds, requestId }) {
  const plugin = name ?? pluginAlias;
  if (!plugin) throw new SyncError('invalid-request', '缺少插件名。');
  const pm = assertPluginManager(pluginManager);
  if (typeof pm.updateBundle !== 'function') throw new SyncError('plugin-manager-unavailable', '插件管理器不支持 updateBundle。');
  if (!remote || typeof remote.version !== 'string' || remote.version === '') {
    throw new SyncError('not-upgradable', '远程插件缺少版本号，无法自动升级。');
  }
  const updateKind = updateKindAlias ?? localBundle?.update ?? 'registry';
  const safeRequestId = typeof requestId === 'string' && /^[A-Za-z0-9-]{8,80}$/.test(requestId) ? requestId : randomId();
  const options = { requestId: safeRequestId };
  if (Array.isArray(approvedBuilds) && approvedBuilds.length > 0) options.approvedBuilds = approvedBuilds;
  if (updateKind === 'git') {
    if (!hasPinnedCommit(remote.spec)) {
      throw new SyncError('manual-update-required', '该 Git 来源插件无法自动升级：远程 spec 未固定到完整的 40 位提交，请在插件管理器中手动更新。');
    }
    options.spec = remote.spec;
  } else {
    if (typeof pm.listVersions === 'function') {
      try {
        const listed = await pm.listVersions(plugin);
        if (listed && listed.status === 'listed' && typeof listed.registry === 'string' && listed.registry !== '') {
          options.registry = listed.registry;
        }
      } catch {
        // registry lookup is best-effort; updateBundle without registry still works
      }
    }
    if (typeof remote.spec === 'string' && remote.spec !== '' && /^git\+|^github:/i.test(remote.spec)) {
      options.spec = remote.spec;
    }
  }
  let update;
  try {
    update = await pm.updateBundle(plugin, remote.version, options);
  } catch (err) {
    throw new SyncError('upgrade-failed', errorMessage(err), { stage: 'install', target: plugin });
  }
  const summary = summarizeChange(update?.result);
  summary.from = update?.from ?? null;
  summary.to = update?.to ?? null;
  summary.requestId = safeRequestId;
  summary.spec = options.spec || (updateKind === 'git' ? remote.spec : `${plugin}@${remote.version}`);
  if (update?.restore) {
    const restore = summarizeChange(update.restore);
    summary.restore = restore;
    if (!restore.ok) {
      summary.warnings = [...summary.warnings, '升级失败后自动恢复原版本也未成功，请检查插件状态。'];
    }
  }
  return summary;
}

// ---------------------------------------------------------------------------
// Config apply / merge
// ---------------------------------------------------------------------------

function localRawEntry(localCfg, rowId) {
  const entry = localCfg?.entries?.[rowId];
  if (!entry) return null;
  if (isPlainObject(entry.rawEffective)) return entry.rawEffective;
  if (isPlainObject(entry.effective)) return entry.effective;
  return null;
}

function normalizeChoiceMap(fieldChoices, rowId) {
  const map = fieldChoices && isPlainObject(fieldChoices) ? fieldChoices[rowId] : null;
  return isPlainObject(map) ? map : {};
}

function applyFieldChoicesForMerge(remoteEffective, localPublicEffective, rowId, fieldChoices) {
  const desired = deepClone(remoteEffective);
  if (!isPlainObject(localPublicEffective)) return desired;
  const diffs = diffJson(localPublicEffective, remoteEffective);
  const choices = normalizeChoiceMap(fieldChoices, rowId);
  for (const d of diffs) {
    if (choices[d.path] !== 'local') continue;
    const localVal = getAtPointer(localPublicEffective, d.path);
    if (localVal.found) setAtPointer(desired, d.path, localVal.value);
    else deleteAtPointer(desired, d.path);
  }
  return desired;
}

function publicEntriesForBaseline(entries) {
  return sortKeysDeep(entries);
}

/** Best-effort restore of a row edited earlier in a failed apply (back to the local raw override). */
async function restoreEditedRow(configEditor, row, raw) {
  if (!row) return;
  try {
    if (isPlainObject(raw)) await configEditor.editRow(row.entry, () => deepClone(raw));
    else await configEditor.editRow(row.entry, (_current, base) => deepClone(isPlainObject(base) ? base : {}));
  } catch { /* best effort: the caller still reports the original failure */ }
}

/**
 * Apply remote config (mode 'remote') or a field-level merge (mode 'merge') through configEditor.editRow.
 * Mutates baseProfile only on full success; returns {ok, ...} or {ok:false, error, ...}.
 */
export async function applyConfig({
  configEditor, local, localSnapshot, remote, remoteSnapshot, baseProfile, baselineProfile,
  plugin, mode = 'remote', fieldChoices = {}, allowVersionMismatch = false, allowLocalOverwrite = false, passphrase = '',
}) {
  const localSnap = localSnapshot ?? local;
  const remoteSnap = remoteSnapshot ?? remote;
  const baseProf = baselineProfile ?? baseProfile;
  local = localSnap;
  remote = remoteSnap;
  baseProfile = baseProf;
  if (!configEditor || typeof configEditor.editRow !== 'function' || typeof configEditor.configuration !== 'function') {
    throw new SyncError('config-editor-unavailable', 'DSH 配置编辑器当前不可用，无法应用配置。');
  }
  if (!isPlainObject(baseProfile) || !isPlainObject(baseProfile.plugins)) {
    throw new SyncError('internal-error', '缺少 baseline 容器');
  }
  const localPlugin = (local?.plugins || []).find((p) => p.name === plugin) ?? null;
  const remotePlugin = (remote?.plugins || []).find((p) => p.name === plugin) ?? null;
  const remoteCfg = remote?.configs?.[plugin] ?? null;
  const localCfg = local?.configs?.[plugin] ?? null;
  const remotePub = publicEntries(remoteCfg);
  const localPub = publicEntries(localCfg);
  const remoteHasConfig = !!remoteCfg && Object.keys(remotePub).length > 0;
  if (!localPlugin) {
    throw new SyncError('plugin-not-installed', '本机尚未安装该插件，请先安装后再应用配置。');
  }
  if (!remotePlugin) {
    throw new SyncError('not-in-remote', '远程快照中没有该插件，已拒绝应用或删除本机配置。');
  }
  const baseEntry = baseProfile.plugins[plugin] ?? null;
  const stateInfo = configStateFor({
    baseEntry, deleted: deletionPaths(remote, 'configs', plugin),
    localConfig: localCfg,
    remoteConfig: remoteCfg,
    baseEntries: baseEntry?.config ?? null,
    baselineKnown: baseEntry !== null,
    localVersion: localPlugin.version ?? null,
    remoteVersion: remotePlugin?.version ?? null,
    resolution: baseEntry?.configResolution ?? null,
  });
  const versionDiffers = versionsDiffer(localPlugin.version, remotePlugin?.version);
  if (versionDiffers && !allowVersionMismatch) {
    throw new SyncError('version-conflict', '本机与远程插件版本不一致，请先在版本冲突处理中选择处理方式。', {
      localVersion: localPlugin.version ?? null,
      remoteVersion: remotePlugin?.version ?? null,
    });
  }
  if (stateInfo.state === 'local-changed' && mode !== 'merge' && !allowLocalOverwrite) {
    throw new SyncError('local-changed', '本机配置已修改，请在差异中确认处理方式。');
  }
  if ((stateInfo.state === 'conflict' || stateInfo.state === 'version-conflict') && !allowLocalOverwrite) {
    throw new SyncError(stateInfo.state, '配置存在冲突，需要显式选择保留本机、使用远程或合并。');
  }
  if (stateInfo.unsyncable) {
    throw new SyncError('unsyncable', '本机配置包含不可序列化的值（如 !!js），无法同步。');
  }

  // Remote has no config (deleted or never uploaded): "use remote / merge remote" means removing the
  // local profile-patch override (restoring the plugin's inherited/default config). "keep local" via
  // merge (explicit root choice) writes nothing. No remote passphrase/secret handling is needed.
  if (!remoteHasConfig) {
    const rows = await configEditor.configuration();
    const rowById = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      const id = row?.entry?.options?.id;
      if (typeof id === 'string') rowById.set(id, row);
    }
    const errors = [];
    const kept = [];
    const toClear = [];
    for (const rowId of Object.keys(localPub).sort()) {
      const choices = normalizeChoiceMap(fieldChoices, rowId);
      if (mode === 'merge' && choices[''] === 'local') {
        kept.push(rowId);
        continue;
      }
      const row = rowById.get(rowId);
      if (!row) {
        errors.push({ rowId, code: 'missing-row', message: `缺少配置行 ${rowId}，无法移除本机配置。` });
        continue;
      }
      toClear.push({ rowId, row });
    }
    // Pre-check every row before touching anything: a missing row must not leave other rows cleared.
    if (errors.length > 0) {
      return {
        ok: false,
        mode,
        state: stateInfo.state,
        appliedEntries: [],
        clearedEntries: [],
        keptEntries: kept,
        skipped: kept,
        warnings: [],
        entryErrors: errors,
        baselineUpdated: false,
        error: {
          code: 'apply-config-failed',
          message: errors.length === 1 ? errors[0].message : `有 ${errors.length} 个配置行未能处理，未修改本机配置，baseline 未更新。`,
          details: { errors },
        },
      };
    }
    const cleared = [];
    try {
      for (const item of toClear) {
        await configEditor.editRow(item.row.entry, (_current, base) => deepClone(isPlainObject(base) ? base : {}));
        cleared.push(item.rowId);
      }
    } catch (err) {
      for (const rowId of cleared.slice().reverse()) {
        await restoreEditedRow(configEditor, rowById.get(rowId), localRawEntry(localCfg, rowId));
      }
      errors.push({ rowId: toClear[cleared.length]?.rowId ?? null, code: 'edit-failed', message: editFailureMessage(err) });
    }
    if (errors.length > 0) {
      return {
        ok: false,
        mode,
        state: stateInfo.state,
        appliedEntries: [],
        clearedEntries: [],
        keptEntries: kept,
        skipped: kept,
        warnings: [],
        entryErrors: errors,
        baselineUpdated: false,
        error: {
          code: 'apply-config-failed',
          message: errors.length === 1 ? errors[0].message : `有 ${errors.length} 个配置行未能处理，已恢复本机配置，baseline 未更新。`,
          details: { errors },
        },
      };
    }
    const remainingLocal = publicEntries(localCfg);
    for (const rowId of cleared) delete remainingLocal[rowId];
    const localHash = hashEntries(remainingLocal);
    const remoteHash = hashEntries({});
    const entry = ensureBasePlugin(baseProfile, plugin);
    entry.config = null;
    delete entry.configSecretsEnvHash;
    delete entry.configSecretsTag;
    if (versionDiffers) {
      entry.configResolution = {
        localVersion: localPlugin.version ?? null,
        remoteVersion: remotePlugin?.version ?? null,
        localConfigHash: localHash,
        remoteConfigHash: remoteHash,
      };
    } else {
      delete entry.configResolution;
    }
    return {
      ok: true,
      mode,
      state: stateInfo.state,
      appliedEntries: [],
      clearedEntries: cleared,
      keptEntries: kept,
      skipped: kept,
      warnings: cleared.length > 0 ? [`远程没有该插件的配置，已移除本机配置覆盖（${cleared.join(', ')}）。`] : [],
      baselineUpdated: true,
      localHash,
      remoteHash,
    };
  }

  // Remote secrets (decrypted only in memory; wrong passphrase fails loudly when an envelope exists).
  let remoteSecrets = null;
  let secretNotice = null;
  if (remoteCfg.secrets) {
    if (typeof passphrase === 'string' && passphrase !== '') {
      const payload = decryptEnvelope(remoteCfg.secrets, passphrase, configAad(plugin));
      if (!isPlainObject(payload)) throw new SyncError('bad-passphrase', '密钥信封内容格式不正确。');
      remoteSecrets = payload;
    } else {
      secretNotice = '未提供口令：远程加密的密钥值无法读取，将保留本机已有的密钥值。';
    }
  } else {
    // No envelope on the remote side: there are no remote raw secret values at all.
    remoteSecrets = {};
  }

  const warnings = [];
  if (secretNotice) warnings.push(secretNotice);

  // Fresh configuration rows right before editing.
  const rows = await configEditor.configuration();
  const rowById = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = row?.entry?.options?.id;
    if (typeof id === 'string') rowById.set(id, row);
  }

  // Plan everything first (pre-check rows and resolve secrets) so a failure cannot leave rows half-applied.
  const errors = [];
  const remoteRawEntries = remoteCfg.entries || {};
  for (const rowId of Object.keys(remoteRawEntries)) {
    const e = remoteRawEntries[rowId];
    if (isPlainObject(e) && e.unsyncableReason) {
      errors.push({ rowId, code: 'unsyncable', message: `远程配置行 ${rowId} 含不可序列化内容，无法应用。` });
    }
  }

  const skipped = [];
  const localPubAll = publicEntries(localCfg);
  const edits = [];
  for (const rowId of Object.keys(remotePub).sort()) {
    const remoteEntry = remotePub[rowId];
    const choices = normalizeChoiceMap(fieldChoices, rowId);
    if (mode === 'merge' && !Object.prototype.hasOwnProperty.call(localPubAll, rowId) && choices[''] === 'local') {
      // Remote-added row explicitly kept local: do not create the row on this machine.
      skipped.push(rowId);
      continue;
    }
    let desiredPublic;
    if (mode === 'merge') {
      desiredPublic = applyFieldChoicesForMerge(
        remoteEntry.effective,
        localPubAll[rowId]?.effective,
        rowId,
        fieldChoices,
      );
    } else {
      desiredPublic = deepClone(remoteEntry.effective);
    }
    const desiredRaw = deepClone(desiredPublic);
    const localRaw = localRawEntry(localCfg, rowId);
    const markers = collectSecretMarkers(desiredPublic);

    for (const markerPath of markers) {
      const explicit = choices[markerPath];
      const localVal = localRaw ? getAtPointer(localRaw, markerPath) : { found: false };
      const hasLocalSecret = localVal.found && !isSecretMarker(localVal.value);
      const remoteVal = remoteSecrets && isPlainObject(remoteSecrets[rowId])
        ? getAtPointer(remoteSecrets[rowId], markerPath)
        : { found: false };
      // "Use remote" takes the remote secret whenever it is available; without a passphrase (or without
      // a remote value) it falls back to the local secret instead of keeping it unconditionally.
      const defaultChoice = mode === 'merge'
        ? (localRaw ? 'local' : 'remote')
        : (!remoteVal.found && hasLocalSecret ? 'local' : 'remote');
      const choice = explicit === 'remote' || explicit === 'local' ? explicit : defaultChoice;
      if ((choice === 'local' || !remoteVal.found) && hasLocalSecret) {
        setAtPointer(desiredRaw, markerPath, localVal.value);
        continue;
      }
      if (remoteVal.found) {
        setAtPointer(desiredRaw, markerPath, remoteVal.value);
        continue;
      }
      if (remoteSecrets === null) {
        // Remote secret value is needed but no passphrase was supplied.
        throw new SyncError('passphrase-required', '应用该配置需要远程加密的密钥值，请输入口令后重试。', { rowId, path: markerPath });
      }
      // Remote secret is unavailable too: drop the field and warn (never write a bare marker).
      deleteAtPointer(desiredRaw, markerPath);
      warnings.push(`配置行 ${rowId} 的密钥字段 ${markerPath} 在两侧都不可用，已移除。`);
    }

    const row = rowById.get(rowId);
    if (!row) {
      errors.push({ rowId, code: 'missing-row', message: `缺少配置行 ${rowId}，请先安装或启用该插件后再应用。` });
      continue;
    }
    edits.push({ rowId, row, remoteEntry, desiredRaw });
  }

  const keptEntries = [];
  const clears = [];
  for (const rowId of Object.keys(localPubAll).sort()) {
    if (Object.prototype.hasOwnProperty.call(remotePub, rowId)) continue;
    const choices = normalizeChoiceMap(fieldChoices, rowId);
    if (mode === 'merge' && choices[''] === 'local') {
      keptEntries.push(rowId);
      continue;
    }
    const row = rowById.get(rowId);
    if (!row) {
      errors.push({ rowId, code: 'missing-row', message: `缺少配置行 ${rowId}，无法移除本机配置。` });
      continue;
    }
    clears.push({ rowId, row });
  }

  if (errors.length > 0) {
    return {
      ok: false,
      mode,
      state: stateInfo.state,
      appliedEntries: [],
      clearedEntries: [],
      keptEntries,
      skipped,
      warnings,
      entryErrors: errors,
      baselineUpdated: false,
      error: {
        code: 'apply-config-failed',
        message: errors.length === 1 ? errors[0].message : `有 ${errors.length} 个配置行未能处理，未修改本机配置，baseline 未更新。`,
        details: { errors },
      },
    };
  }

  const appliedPublic = {};
  const doneEdits = [];
  const clearedEntries = [];
  let failureRowId = null;
  try {
    for (const edit of edits) {
      failureRowId = edit.rowId;
      await configEditor.editRow(edit.row.entry, () => deepClone(edit.desiredRaw));
      doneEdits.push(edit);
      appliedPublic[edit.rowId] = {
        rowId: edit.rowId,
        moduleName: edit.remoteEntry.moduleName ?? edit.rowId,
        effective: sanitizeConfig(edit.desiredRaw).effective,
      };
    }
    for (const item of clears) {
      failureRowId = item.rowId;
      await configEditor.editRow(item.row.entry, (_current, base) => deepClone(isPlainObject(base) ? base : {}));
      clearedEntries.push(item.rowId);
    }
    failureRowId = null;
  } catch (err) {
    errors.push({ rowId: failureRowId, code: 'edit-failed', message: editFailureMessage(err) });
  }

  if (errors.length > 0) {
    // Roll back edits made by this call (best effort) so a reported failure never leaves local rows dropped.
    for (const rowId of clearedEntries.slice().reverse()) {
      await restoreEditedRow(configEditor, rowById.get(rowId), localRawEntry(localCfg, rowId));
    }
    for (const edit of doneEdits.slice().reverse()) {
      await restoreEditedRow(configEditor, edit.row, localRawEntry(localCfg, edit.rowId));
    }
    return {
      ok: false,
      mode,
      state: stateInfo.state,
      appliedEntries: [],
      clearedEntries: [],
      keptEntries,
      skipped,
      warnings,
      entryErrors: errors,
      baselineUpdated: false,
      error: {
        code: 'apply-config-failed',
        message: errors.length === 1 ? errors[0].message : `有 ${errors.length} 个配置行未能应用，已恢复本机配置，baseline 未更新。`,
        details: { errors },
      },
    };
  }

  // Success: merge local public config (remote-applied entries + untouched local-only entries).
  const mergedLocal = publicEntries(localCfg);
  for (const [rowId, entry] of Object.entries(appliedPublic)) {
    mergedLocal[rowId] = { rowId, moduleName: entry.moduleName, effective: entry.effective };
  }
  for (const rowId of clearedEntries) delete mergedLocal[rowId];
  if (clearedEntries.length > 0) {
    warnings.push(`远程已删除以下插件配置行，已移除本机配置覆盖：${clearedEntries.join(', ')}。`);
  }
  if (keptEntries.length > 0) {
    warnings.push(`已保留本机独有的插件配置行：${keptEntries.join(', ')}。`);
  }
  const localHash = hashEntries(mergedLocal);
  const remoteHash = hashEntries(remotePub);
  const entry = ensureBasePlugin(baseProfile, plugin);
  entry.config = publicEntriesForBaseline(remotePub);
  const cfgEnvFp = envelopeFingerprint(remoteCfg.secrets);
  if (cfgEnvFp && remoteSecrets && local.tagSecrets) entry.configSecretsTag = local.tagSecrets(remoteSecrets);
  else if (!cfgEnvFp || cfgEnvFp !== entry.configSecretsEnvHash) delete entry.configSecretsTag;
  if (cfgEnvFp) entry.configSecretsEnvHash = cfgEnvFp;
  else delete entry.configSecretsEnvHash;
  if (versionDiffers) {
    entry.configResolution = {
      localVersion: localPlugin.version ?? null,
      remoteVersion: remotePlugin?.version ?? null,
      localConfigHash: localHash,
      remoteConfigHash: remoteHash,
    };
  } else {
    delete entry.configResolution;
  }
  return {
    ok: true,
    mode,
    state: stateInfo.state,
    appliedEntries: Object.keys(appliedPublic),
    clearedEntries,
    keptEntries,
    skipped: [...skipped, ...keptEntries],
    warnings,
    baselineUpdated: true,
    localHash,
    remoteHash,
  };
}

function editFailureMessage(err) {
  if (err instanceof Error) return err.message;
  if (isPlainObject(err) && typeof err.message === 'string') return err.message;
  return String(err);
}

/** Keep local config (no writes): align baseline.config with remote and record a version-conflict resolution. */
export function keepLocalConfig({ local, localSnapshot, remote, remoteSnapshot, baseProfile, baselineProfile, plugin }) {
  local = localSnapshot ?? local;
  remote = remoteSnapshot ?? remote;
  baseProfile = baselineProfile ?? baseProfile;
  if (!isPlainObject(baseProfile) || !isPlainObject(baseProfile.plugins)) {
    throw new SyncError('internal-error', '缺少 baseline 容器');
  }
  const remoteCfg = remote?.configs?.[plugin] ?? null;
  const remotePub = publicEntries(remoteCfg);
  const localPlugin = (local?.plugins || []).find((p) => p.name === plugin) ?? null;
  const remotePlugin = (remote?.plugins || []).find((p) => p.name === plugin) ?? null;
  if (!localPlugin) throw new SyncError('plugin-not-installed', '本机尚未安装该插件。');
  const localCfg = local?.configs?.[plugin] ?? null;
  const localPub = publicEntries(localCfg);
  const entry = ensureBasePlugin(baseProfile, plugin);
  // Remote config may be absent (deleted): keep local config as-is, align baseline with remote (null).
  entry.config = Object.keys(remotePub).length > 0 ? publicEntriesForBaseline(remotePub) : null;
  const cfgEnvFp = envelopeFingerprint(remoteCfg?.secrets);
  if (!cfgEnvFp) delete entry.configSecretsTag;
  else if (cfgEnvFp !== entry.configSecretsEnvHash || !entry.configSecretsTag) entry.configSecretsTag = null;
  if (cfgEnvFp) entry.configSecretsEnvHash = cfgEnvFp;
  else delete entry.configSecretsEnvHash;
  if (versionsDiffer(localPlugin.version, remotePlugin?.version)) {
    entry.configResolution = {
      localVersion: localPlugin.version ?? null,
      remoteVersion: remotePlugin?.version ?? null,
      localConfigHash: hashEntries(localPub),
      remoteConfigHash: hashEntries(remotePub),
    };
  } else {
    delete entry.configResolution;
  }
  return {
    ok: true,
    decision: 'local',
    config: { state: entry.config ? 'equal' : 'none' },
    baselineUpdated: true,
  };
}

// ---------------------------------------------------------------------------
// Data apply
// ---------------------------------------------------------------------------

const BASE64_RE = /^[A-Za-z0-9+/]*={0,2}$/;

function decodeBase64Strict(text) {
  if (typeof text !== 'string') throw new SyncError('invalid-merge', '合并内容必须是 base64 字符串。');
  const compact = text.replace(/\s+/g, '');
  if (compact.length % 4 !== 0 || !BASE64_RE.test(compact)) {
    throw new SyncError('invalid-merge', '合并内容的 base64 编码无效。');
  }
  return Buffer.from(compact, 'base64');
}

function timestampForDir(now) {
  return nowIso(now).replace(/[:.]/g, '-');
}

function decryptDataSecrets(remoteData, plugin, passphrase) {
  const env = remoteData?.secretsEnvelope;
  if (!env) return null;
  if (typeof passphrase !== 'string' || passphrase === '') return null;
  const payload = decryptEnvelope(env, passphrase, dataAad(plugin));
  if (!isPlainObject(payload)) throw new SyncError('bad-passphrase', '数据密钥信封格式不正确。');
  const out = {};
  for (const [rel, rec] of Object.entries(payload)) {
    if (!isSafeRelPath(rel) || !isPlainObject(rec) || typeof rec.contentBase64 !== 'string') continue;
    const content = Buffer.from(rec.contentBase64, 'base64');
    out[rel] = { content, sha256: sha256Bytes(content) };
  }
  return out;
}

/**
 * Apply per-file data decisions from remote (or merged text) into the plugin data directory.
 * fileChoices: { [path]: { choice: 'local'|'remote'|'merged', contentBase64? } }
 * Mutates baseProfile on success; returns {ok, written, deleted, skipped, conflictsLeft, backupDir, warnings, baselineUpdated}.
 */
export async function applyData({
  dshHome, ownDataDir, local, localSnapshot, remote, remoteSnapshot, baseProfile, baselineProfile,
  plugin, fileChoices = {}, passphrase = '', syncSecrets = false, now = Date.now,
}) {
  local = localSnapshot ?? local;
  remote = remoteSnapshot ?? remote;
  baseProfile = baselineProfile ?? baseProfile;
  if (!isPlainObject(baseProfile) || !isPlainObject(baseProfile.plugins)) {
    throw new SyncError('internal-error', '缺少 baseline 容器');
  }
  const localPlugin = (local?.plugins || []).find((p) => p.name === plugin) ?? null;
  const remotePlugin = (remote?.plugins || []).find((p) => p.name === plugin) ?? null;
  if (!remotePlugin) {
    throw new SyncError('not-in-remote', '远程快照中没有该插件，已拒绝应用或删除本机数据。');
  }
  const localData = local?.data?.[plugin] ?? null;
  const remoteData = remote?.data?.[plugin] ?? null;
  const baseEntry = baseProfile.plugins[plugin] ?? null;
  let decryptedSecrets = null;
  try {
    decryptedSecrets = syncSecrets ? decryptDataSecrets(remoteData, plugin, passphrase) : null;
  } catch (err) {
    if (err instanceof SyncError && err.code === 'passphrase-required') decryptedSecrets = null;
    else throw err;
  }
  const state = dataStateFor({
    deleted: deletionPaths(remote, 'data', plugin),
    localData,
    remoteData,
    baseData: baseEntry?.data ?? null,
    encryptionEnabled: !!syncSecrets,
    decryptedSecrets,
  });
  const choices = isPlainObject(fileChoices) ? fileChoices : {};
  const warnings = [];
  const skipped = [];
  const unresolved = [];
  const passphraseNeeded = [];
  const writes = []; // {path, content}
  const deletes = []; // path
  const baselineOps = []; // {path, hash|null}

  for (const [relPath, file] of Object.entries(state.files)) {
    const status = file.status;
    const spec = isPlainObject(choices[relPath]) ? choices[relPath] : null;
    const explicit = spec && ['local', 'remote', 'merged'].includes(spec.choice) ? spec.choice : null;
    const lm = file.local;
    const rm = file.remote;

    if (status === 'equal') {
      if (explicit) skipped.push({ path: relPath, reason: 'equal' });
      continue;
    }

    let choice;
    if (status === 'conflict') {
      if (!explicit) { unresolved.push(relPath); continue; }
      choice = explicit;
    } else if (status === 'remote-encrypted-locked') {
      if (explicit === 'local') choice = 'local';
      else if (!syncSecrets) {
        throw new SyncError('secret-sync-disabled', `远程加密文件 ${relPath} 需要启用“加密同步密钥”设置后才能解密应用。`, { path: relPath });
      } else if (!decryptedSecrets) { passphraseNeeded.push(relPath); continue; }
      else choice = explicit || 'remote';
    } else if (status === 'remote-changed' || status === 'remote-only') {
      choice = explicit || 'remote';
    } else if (status === 'local-changed' || status === 'local-only' || status === 'local-secret-omitted') {
      choice = explicit || 'local';
    } else {
      choice = explicit || 'local';
    }

    // 'remote' when remote file no longer exists means: remote deletion wins.
    if (choice === 'local') {
      const align = explicit === 'local' && status !== 'local-changed' && status !== 'local-only' && status !== 'local-secret-omitted';
      if (align) {
        // Keep local file, but remember it now diverges from remote (or matches deletion).
        baselineOps.push({ path: relPath, hash: rm && !rm.encrypted ? (rm.sha256 ?? null) : null });
      } else {
        skipped.push({ path: relPath, reason: 'kept-local' });
      }
      continue;
    }

    if (choice === 'merged') {
      if (rm?.encrypted || lm?.secret && !rm) {
        throw new SyncError('invalid-merge', `密钥文件 ${relPath} 不支持合并编辑，只能整文件选择本机或远程。`);
      }
      const kind = rm?.kind ?? lm?.kind ?? 'binary';
      if (kind !== 'text' || rm?.kind === 'binary' || lm?.kind === 'binary') {
        throw new SyncError('invalid-merge', `二进制文件 ${relPath} 不支持合并编辑，只能整文件选择本机或远程。`);
      }
      const content = decodeBase64Strict(spec.contentBase64);
      if (content.length > DATA_LIMITS.maxTextBytes) {
        throw new SyncError('invalid-merge', `合并内容超过 ${DATA_LIMITS.maxTextBytes} 字节上限。`);
      }
      writes.push({ path: relPath, content });
      baselineOps.push({ path: relPath, hash: rm && rm.sha256 ? rm.sha256 : null });
      continue;
    }

    // choice === 'remote'
    if (rm && rm.encrypted) {
      if (!syncSecrets) {
        throw new SyncError('secret-sync-disabled', `远程加密文件 ${relPath} 需要启用“加密同步密钥”设置后才能解密应用。`, { path: relPath });
      }
      const dec = decryptedSecrets?.[relPath];
      if (!dec) { passphraseNeeded.push(relPath); continue; }
      writes.push({ path: relPath, content: dec.content });
      baselineOps.push({ path: relPath, hash: null }); // never store secret hashes in baseline
      continue;
    }
    if (rm && (rm.sha256 || rm.decryptedSha)) {
      const blob = readRemoteDataBlob(remoteData, relPath);
      if (!blob) {
        throw new SyncError('remote-file-missing', `远程数据文件缺失：${relPath}，请重新拉取远程。`);
      }
      const actual = sha256Bytes(blob);
      if (rm.sha256 && actual !== rm.sha256) {
        throw new SyncError('corrupt-remote', `远程数据文件校验失败：${relPath}，请重新拉取远程。`);
      }
      writes.push({ path: relPath, content: blob });
      baselineOps.push({ path: relPath, hash: rm.sha256 ?? null });
      continue;
    }
    // Remote has no file: applying remote deletes the local file.
    if (lm) {
      deletes.push(relPath);
      baselineOps.push({ path: relPath, hash: null });
    }
  }

  if (unresolved.length > 0) {
    throw new SyncError('conflict-unresolved', `还有 ${unresolved.length} 个冲突文件未选择处理方式。`, { paths: unresolved });
  }
  if (passphraseNeeded.length > 0) {
    throw new SyncError('passphrase-required', '应用远程加密数据需要正确的口令，请输入口令后重试。', { paths: passphraseNeeded });
  }

  const root = resolvePluginDataDir(dshHome, plugin) || primaryDataDir(dshHome, plugin);
  if (!root) throw new SyncError('unsafe-path', '该插件的数据目录名被保留，无法写入。');
  const dshHomeResolved = path.resolve(dshHome);
  const rootRel = path.relative(dshHomeResolved, path.resolve(root));
  if (rootRel === '' || rootRel.startsWith('..') || path.isAbsolute(rootRel)) {
    throw new SyncError('unsafe-path', '数据目录超出 DSH home。');
  }

  writes.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  deletes.sort();

  // Pre-validate every path before touching the filesystem.
  for (const w of writes) resolveInside(root, w.path, { allowMissing: true });
  for (const d of deletes) {
    try { resolveInside(root, d, { allowMissing: true }); } catch (err) { if (!/不存在/.test(String(err?.message))) throw err; }
  }

  // A remote write over an existing local file that was not part of the local snapshot (oversized or
  // unreadable file, incomplete capture, or data dir of an uninstalled plugin) would destroy content we
  // never read. Refuse instead of overwriting.
  for (const w of writes) {
    const info = state.files[w.path];
    if (info && info.local) continue;
    const target = resolveInside(root, w.path, { allowMissing: true });
    let present = false;
    try {
      const st = fs.lstatSync(target);
      present = !st.isDirectory();
    } catch (err) {
      if (!err || err.code !== 'ENOENT') throw err;
    }
    if (present) {
      throw new SyncError(
        'local-data-uncaptured',
        `本机数据目录中存在未纳入快照的文件：${w.path}（可能因文件过大、不可读或插件未安装），已拒绝用远程文件覆盖，请先确认或移走该文件后重试。`,
        { path: w.path },
      );
    }
  }

  // Backup existing affected files.
  let backupDir = null;
  const affectedExisting = [];
  for (const w of writes) {
    try {
      const target = resolveInside(root, w.path, { allowMissing: true });
      const st = fs.lstatSync(target);
      if (st.isFile()) affectedExisting.push({ path: w.path, op: 'write', target });
    } catch (err) {
      if (err && err.code !== 'ENOENT') throw err;
    }
  }
  for (const d of deletes) {
    try {
      const target = resolveInside(root, d, { allowMissing: true });
      const st = fs.lstatSync(target);
      if (st.isFile()) affectedExisting.push({ path: d, op: 'delete', target });
    } catch (err) {
      if (err && err.code !== 'ENOENT') throw err;
    }
  }
  if (affectedExisting.length > 0 && ownDataDir) {
    const safe = safeName(plugin);
    backupDir = path.join(ownDataDir, 'backups', timestampForDir(now), safe);
    const filesRoot = path.join(backupDir, 'files');
    for (const item of affectedExisting) {
      const dest = resolveInside(filesRoot, item.path, { allowMissing: true });
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(item.target, dest);
    }
    fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, 'metadata.json'), `${JSON.stringify({
      plugin, timestamp: nowIso(now), files: affectedExisting.map((i) => ({ path: i.path, op: i.op })),
    }, null, 2)}\n`);
  }

  const written = [];
  const deleted = [];
  for (const w of writes) {
    const target = resolveInside(root, w.path, { allowMissing: true });
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const tmp = path.join(path.dirname(target), `.${path.basename(target)}.${process.pid}.${randomId().slice(0, 8)}.tmp`);
    fs.writeFileSync(tmp, w.content);
    try {
      fs.renameSync(tmp, target);
    } catch (err) {
      try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
      throw err;
    }
    written.push(w.path);
  }
  for (const d of deletes) {
    let target;
    try {
      target = resolveInside(root, d, { allowMissing: true });
    } catch {
      continue;
    }
    try {
      const st = fs.lstatSync(target);
      if (!st.isFile() || st.isSymbolicLink()) continue;
      fs.unlinkSync(target);
      deleted.push(d);
    } catch (err) {
      if (!err || err.code !== 'ENOENT') throw err;
    }
  }

  // Baseline updates only for decisions that were actually applied/aligned.
  let baselineUpdated = false;
  if (baselineOps.length > 0) {
    const entry = ensureBasePlugin(baseProfile, plugin);
    let data = isPlainObject(entry.data) ? { ...entry.data } : {};
    let changed = false;
    for (const op of baselineOps) {
      if (typeof op.hash === 'string' && op.hash !== '') {
        if (data[op.path] !== op.hash) { data[op.path] = op.hash; changed = true; }
      } else if (Object.prototype.hasOwnProperty.call(data, op.path)) {
        delete data[op.path];
        changed = true;
      }
    }
    if (changed) {
      entry.data = Object.keys(data).length > 0 ? data : null;
      baselineUpdated = true;
    }
    // Ciphertext fingerprint of the remote secrets envelope (never plaintext/hashes of secrets):
    // lets /diff tell whether the encrypted blob changed even when it cannot be decrypted.
    const dataEnvFp = envelopeFingerprint(remoteData?.secretsEnvelope);
    if (dataEnvFp) {
      if (entry.dataSecretsEnvHash !== dataEnvFp) { entry.dataSecretsEnvHash = dataEnvFp; baselineUpdated = true; }
    } else if (entry.dataSecretsEnvHash !== undefined) {
      delete entry.dataSecretsEnvHash;
      baselineUpdated = true;
    }
  }

  return {
    ok: true,
    plugin,
    written,
    deleted,
    skipped,
    conflictsLeft: [],
    backupDir,
    warnings,
    baselineUpdated,
  };
}

export { baseEntries, localRawEntry };
