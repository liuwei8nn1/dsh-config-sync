// Independent DSH setting sources: official profile overrides ("builtin") and storage-domain settings (ACP).
import fs from 'node:fs';
import path from 'node:path';
import {
  SyncError, isPlainObject, deepClone, isJsonSerializable, sortKeysDeep, safeName, sha256Bytes, nowIso,
} from './util.js';
import { OFFICIAL_SCOPES } from './constants.js';
import {
  decryptEnvelope, settingsAad, collectSecretMarkers, sanitizeConfig, isSecretMarker, envelopeFingerprint,
} from './secrets.js';
import { publicEntries, deletionPaths, configStateFor, hashEntries } from './compare.js';
import { diffJson, getAtPointer, setAtPointer, deleteAtPointer } from './diff.js';
import { atomicWriteFile } from './store.js';

export const BUILTIN_SOURCE_ID = 'builtin';
export const ACP_SOURCE_ID = 'storage:acp_settings';

export const SETTING_SOURCES = Object.freeze([
  Object.freeze({
    id: BUILTIN_SOURCE_ID,
    kind: 'builtin',
    owner: 'DSH 内置',
    labelKey: 'settingsBuiltinTitle',
    helpKey: 'settingsBuiltinHelp',
    requiresRestart: false,
  }),
  Object.freeze({
    id: ACP_SOURCE_ID,
    kind: 'storage',
    owner: '@miorin/dsh-acp-agents',
    labelKey: 'settingsSourceAcpLabel',
    helpKey: 'settingsSourceAcpHelp',
    requiresRestart: true,
    storageFile: ['storages', 'acp_settings.json'],
    rowId: 'settings.overrides',
    moduleName: '@miorin/dsh-acp-agents',
  }),
]);

export function getSettingSourceDef(sourceId) {
  return SETTING_SOURCES.find((s) => s.id === sourceId) || null;
}

// ---------------------------------------------------------------------------
// Builtin profile override source (official @deepseek-ai/* plugin rows)
// ---------------------------------------------------------------------------

// Account/onboarding/auth/network/telemetry are deliberately excluded: never risk breaking
// login or DSH startup just because an override can technically be serialized.
const BUILTIN_EXCLUDED_ROW_IDS = new Set(['ui-settings-account', 'ui-settings-general']);
const BUILTIN_EXCLUDED_ROW_RE = /(^|[-_.])(account|auth|credential|login|onboarding|welcome|notice|guide|tutorial|analytics|telemetry|updater|auto-update|update-check|remote-connection|relay|tunnel|bridge)([-_.]|$)/i;
const BUILTIN_EXCLUDED_MODULE_RE = /(authentication|account|analytics|telemetry|credential|updater|remote-connection|relay|tunnel|mobile|deepseek-account)/i;

export function isBuiltinRowIncluded(rowId, moduleName) {
  if (typeof rowId !== 'string' || rowId === '') return false;
  if (typeof moduleName !== 'string' || !OFFICIAL_SCOPES.some((prefix) => moduleName.startsWith(prefix))) return false;
  if (BUILTIN_EXCLUDED_ROW_IDS.has(rowId)) return false;
  if (BUILTIN_EXCLUDED_ROW_RE.test(rowId)) return false;
  if (BUILTIN_EXCLUDED_MODULE_RE.test(moduleName)) return false;
  return true;
}

function unsyncableEntry(rowId, moduleName, reason) {
  return {
    rowId,
    moduleName: typeof moduleName === 'string' ? moduleName : '',
    effective: null,
    secretPaths: [],
    unsyncableReason: reason,
  };
}

function sanitizedEntry(rowId, moduleName, raw, extraSanitizeOptions, extraMeta = {}) {
  if (!isJsonSerializable(raw)) {
    return unsyncableEntry(rowId, moduleName, '含不可序列化配置（如 !!js 表达式或函数），不同步');
  }
  const { effective, secretPaths, rawSecrets } = sanitizeConfig(raw, extraSanitizeOptions);
  return {
    rowId,
    moduleName: typeof moduleName === 'string' ? moduleName : '',
    effective,
    secretPaths,
    rawEffective: deepClone(raw),
    rawSecrets,
    ...extraMeta,
  };
}

export async function captureBuiltinSettings({ configEditor } = {}) {
  const entries = {};
  if (!configEditor || typeof configEditor.configuration !== 'function') return { entries };
  let rows;
  try {
    rows = await configEditor.configuration();
  } catch (err) {
    throw new SyncError('local-capture-failed', `读取 DSH 配置失败：${err?.message || String(err)}`);
  }
  if (!Array.isArray(rows)) {
    throw new SyncError('local-capture-failed', '读取 DSH 配置失败：配置编辑器返回了无效结果。');
  }
  for (const row of rows) {
    if (!row) continue;
    const entry = row.entry ?? row;
    const options = entry && entry.options ? entry.options : entry;
    if (!options || typeof options !== 'object') continue;
    const rowId = options.id;
    const moduleName = options.name;
    if (typeof rowId !== 'string' || rowId === '') continue;
    if (!isBuiltinRowIncluded(rowId, moduleName)) continue;
    const override = isPlainObject(row.override) ? row.override : {};
    if (Object.keys(override).length === 0) continue;
    entries[rowId] = sanitizedEntry(rowId, moduleName, override);
  }
  const sorted = {};
  for (const id of Object.keys(entries).sort()) sorted[id] = entries[id];
  return { entries: sorted };
}

// ---------------------------------------------------------------------------
// Storage-domain source: @miorin/dsh-acp-agents storage file
// ---------------------------------------------------------------------------

const ACP_STORAGE_KEYS = ['env', 'headers'];

function acpStorageFile(dshHome) {
  return path.join(dshHome, 'storages', 'acp_settings.json');
}

function readAcpStorageState(dshHome) {
  const filePath = acpStorageFile(dshHome);
  let text = null;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return { filePath, exists: false, text: null, hash: null, payload: null, error: null };
    return { filePath, exists: false, text: null, hash: null, payload: null, error: `无法读取 acp_settings.json：${err.message}` };
  }
  const hash = sha256Bytes(Buffer.from(text, 'utf8'));
  try {
    const payload = JSON.parse(text);
    if (!isPlainObject(payload)) {
      return { filePath, exists: true, text, hash, payload: null, error: 'acp_settings.json 顶层不是对象' };
    }
    return { filePath, exists: true, text, hash, payload, error: null };
  } catch (err) {
    return { filePath, exists: true, text, hash, payload: null, error: `acp_settings.json 不是合法 JSON：${err.message}` };
  }
}

function readAcpOverrides(payload) {
  if (!isPlainObject(payload)) return { overrides: {}, error: 'acp_settings.json 顶层不是对象' };
  const unitName = payload?.unit?.name;
  if (typeof unitName === 'string' && unitName !== '' && unitName !== 'acp_settings') {
    return { overrides: {}, error: `acp_settings.json 存储域名不匹配：${unitName}` };
  }
  const overrides = payload?.tables?.settings?.overrides;
  if (overrides === undefined || overrides === null) return { overrides: {} };
  if (!isPlainObject(overrides)) return { overrides: {}, error: 'acp_settings.json 的 tables.settings.overrides 不是对象' };
  return { overrides };
}

function writeAcpOverridesPayload(payload, overrides) {
  const out = isPlainObject(payload)
    ? deepClone(payload)
    : { unit: { name: 'acp_settings', version: 1 }, global: null, tables: { settings: {} } };
  if (!isPlainObject(out.unit)) out.unit = { name: 'acp_settings', version: 1 };
  if (!isPlainObject(out.tables)) out.tables = {};
  if (!isPlainObject(out.tables.settings)) out.tables.settings = {};
  if (isPlainObject(overrides) && Object.keys(overrides).length > 0) {
    out.tables.settings.overrides = deepClone(overrides);
  } else {
    delete out.tables.settings.overrides;
  }
  return out;
}

export function captureAcpStorageSettings({ dshHome } = {}) {
  const def = getSettingSourceDef(ACP_SOURCE_ID);
  const rowId = def.rowId;
  const moduleName = def.moduleName;
  if (typeof dshHome !== 'string' || dshHome === '') {
    return { entries: {}, storage: { exists: false, fileHash: null } };
  }
  const state = readAcpStorageState(dshHome);
  const storage = { exists: !!state.exists, fileHash: state.hash ?? null };
  // Check the read error first: a non-ENOENT read failure also reports exists=false, and must stay
  // unsyncable (preserving the remote setting) instead of looking like "no local settings".
  if (state.error) {
    return { entries: { [rowId]: unsyncableEntry(rowId, moduleName, state.error) }, storage };
  }
  if (!state.exists) return { entries: {}, storage };
  const read = readAcpOverrides(state.payload);
  if (read.error) {
    return { entries: { [rowId]: unsyncableEntry(rowId, moduleName, read.error) }, storage };
  }
  if (!isPlainObject(read.overrides) || Object.keys(read.overrides).length === 0) {
    return { entries: {}, storage };
  }
  return {
    entries: {
      [rowId]: sanitizedEntry(rowId, moduleName, read.overrides, { forceSensitiveKeys: ACP_STORAGE_KEYS }),
    },
    storage,
  };
}

export async function captureLocalSettings({ configEditor, dshHome } = {}) {
  const settings = {};
  const builtin = await captureBuiltinSettings({ configEditor });
  settings[BUILTIN_SOURCE_ID] = { entries: builtin.entries };
  const acp = captureAcpStorageSettings({ dshHome });
  settings[ACP_SOURCE_ID] = acp;
  return settings;
}

// ---------------------------------------------------------------------------
// Comparison rows for the settings section
// ---------------------------------------------------------------------------

export function compareSettingSources({ local, remote, baselineProfile = null } = {}) {
  const localMap = isPlainObject(local?.settings) ? local.settings : {};
  const remoteMap = isPlainObject(remote?.settings) ? remote.settings : {};
  const baseMap = isPlainObject(baselineProfile?.settings) ? baselineProfile.settings : {};
  const knownIds = SETTING_SOURCES.map((s) => s.id);
  const extraIds = [...Object.keys(localMap), ...Object.keys(remoteMap)].filter((id) => !knownIds.includes(id)).sort();
  const ids = [...knownIds, ...extraIds];
  return ids.map((id) => {
    const def = getSettingSourceDef(id);
    const remoteCfg = remoteMap[id] || null;
    const localCfg = localMap[id] || null;
    const baseEntry = isPlainObject(baseMap[id]) ? baseMap[id] : null;
    const layout = def || {
      id,
      kind: remoteCfg?.kind || 'settings',
      owner: null,
      labelKey: remoteCfg?.labelKey ?? null,
      helpKey: null,
      requiresRestart: !!remoteCfg?.requiresRestart,
    };
    const cfg = configStateFor({
      baseEntry, deleted: deletionPaths(remote, 'settings', id),
      localConfig: localCfg && isPlainObject(localCfg.entries) && Object.keys(localCfg.entries).length > 0 ? localCfg : null,
      remoteConfig: remoteCfg,
      baseEntries: baseEntry?.config ?? null,
      baselineKnown: baseEntry !== null,
    });
    return {
      id,
      key: `source:${id}`,
      kind: layout.kind,
      owner: layout.owner ?? null,
      labelKey: layout.labelKey ?? null,
      helpKey: layout.helpKey ?? null,
      requiresRestart: !!(layout.requiresRestart ?? remoteCfg?.requiresRestart),
      config: cfg,
    };
  });
}

// ---------------------------------------------------------------------------
// Apply helpers
// ---------------------------------------------------------------------------

function ensureSettingsBase(baseProfile) {
  if (!isPlainObject(baseProfile)) throw new SyncError('internal-error', '缺少 baseline 容器');
  if (!isPlainObject(baseProfile.settings)) baseProfile.settings = {};
  return baseProfile.settings;
}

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

function sourceStateOf({ localSnapshot, remoteSnapshot, baselineProfile, sourceId }) {
  const localCfg = localSnapshot?.settings?.[sourceId] ?? null;
  const remoteCfg = remoteSnapshot?.settings?.[sourceId] ?? null;
  const baseMap = isPlainObject(baselineProfile?.settings) ? baselineProfile.settings : {};
  const baseEntry = isPlainObject(baseMap[sourceId]) ? baseMap[sourceId] : null;
  const state = configStateFor({
    baseEntry, deleted: deletionPaths(remoteSnapshot, 'settings', sourceId),
    localConfig: localCfg && isPlainObject(localCfg.entries) && Object.keys(localCfg.entries).length > 0 ? localCfg : null,
    remoteConfig: remoteCfg,
    baseEntries: baseEntry?.config ?? null,
    baselineKnown: baseEntry !== null,
  });
  return { localCfg, remoteCfg, baseEntry, state };
}

function editFailureMessage(err) {
  if (err instanceof Error) return err.message;
  if (isPlainObject(err) && typeof err.message === 'string') return err.message;
  return String(err);
}

/** Best-effort restore of a row edited earlier in a failed apply (back to the local raw override). */
async function restoreEditedRow(configEditor, row, raw) {
  if (!row) return;
  try {
    if (isPlainObject(raw)) await configEditor.editRow(row.entry, () => deepClone(raw));
    else await configEditor.editRow(row.entry, (_current, base) => deepClone(isPlainObject(base) ? base : {}));
  } catch { /* best effort: the caller still reports the original failure */ }
}

function baselineSettingFromRemote(remoteCfg, local, payload, prev) {
  const pub = publicEntries(remoteCfg);
  const out = { config: Object.keys(pub).length > 0 ? sortKeysDeep(pub) : null };
  const fp = envelopeFingerprint(remoteCfg?.secrets);
  if (fp) {
    out.configSecretsEnvHash = fp;
    if (payload && local?.tagSecrets) out.configSecretsTag = local.tagSecrets(payload);
    else if (fp === prev?.configSecretsEnvHash && prev.configSecretsTag !== undefined) out.configSecretsTag = prev.configSecretsTag;
  }
  return out;
}

function failResult({ mode, state, warnings, errors }) {
  return {
    ok: false,
    mode,
    state,
    appliedEntries: [],
    skipped: [],
    warnings,
    entryErrors: errors,
    baselineUpdated: false,
    error: {
      code: 'apply-config-failed',
      message: errors.length === 1 ? errors[0].message : `有 ${errors.length} 个配置行未能处理，baseline 未更新。`,
      details: { errors },
    },
  };
}

/**
 * Apply official builtin overrides (remote or per-field merge) through configEditor.editRow.
 */
export async function applyBuiltinSettings({
  configEditor, localSnapshot, remoteSnapshot, baselineProfile, mode = 'remote',
  fieldChoices = {}, allowLocalOverwrite = false, passphrase = '',
}) {
  if (!configEditor || typeof configEditor.editRow !== 'function' || typeof configEditor.configuration !== 'function') {
    throw new SyncError('config-editor-unavailable', 'DSH 配置编辑器当前不可用，无法应用 DSH 内置设置。');
  }
  const settingsBase = ensureSettingsBase(baselineProfile);
  const { localCfg, remoteCfg, state: stateInfo } = sourceStateOf({
    localSnapshot, remoteSnapshot, baselineProfile, sourceId: BUILTIN_SOURCE_ID,
  });
  if (stateInfo.unsyncable) {
    throw new SyncError('unsyncable', '本机 DSH 内置设置包含不可序列化的值（如 !!js），无法同步。');
  }
  if (stateInfo.state === 'local-changed' && mode !== 'merge' && !allowLocalOverwrite) {
    throw new SyncError('local-changed', '本机设置已修改，请在差异中确认处理方式。');
  }
  if (stateInfo.state === 'conflict' && !allowLocalOverwrite) {
    throw new SyncError('conflict', 'DSH 内置设置存在冲突，需要显式选择保留本机、使用远程或合并。');
  }
  const localPub = publicEntries(localCfg);
  const remotePub = publicEntries(remoteCfg);
  const remoteHasConfig = Object.keys(remotePub).length > 0;
  const rows = await configEditor.configuration();
  const rowById = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = row?.entry?.options?.id;
    if (typeof id === 'string') rowById.set(id, row);
  }

  if (!remoteHasConfig) {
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
        errors.push({ rowId, code: 'missing-row', message: `缺少配置行 ${rowId}，无法移除本机配置覆盖。` });
        continue;
      }
      toClear.push({ rowId, row });
    }
    // Pre-check every row before editing anything.
    if (errors.length > 0) return failResult({ mode, state: stateInfo.state, warnings: [], errors });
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
    if (errors.length > 0) return failResult({ mode, state: stateInfo.state, warnings: [], errors });
    settingsBase[BUILTIN_SOURCE_ID] = { config: null };
    return {
      ok: true,
      mode,
      state: stateInfo.state,
      appliedEntries: [],
      clearedEntries: cleared,
      keptEntries: kept,
      skipped: kept,
      warnings: cleared.length > 0 ? [`远程没有 DSH 内置设置，已恢复默认（${cleared.join(', ')}）。`] : [],
      baselineUpdated: true,
    };
  }

  let remoteSecrets = null;
  let secretNotice = null;
  if (remoteCfg.secrets) {
    if (typeof passphrase === 'string' && passphrase !== '') {
      const payload = decryptEnvelope(remoteCfg.secrets, passphrase, settingsAad(BUILTIN_SOURCE_ID));
      if (!isPlainObject(payload)) throw new SyncError('bad-passphrase', '密钥信封内容格式不正确。');
      remoteSecrets = payload;
    } else {
      secretNotice = '未提供口令：远程加密的密钥值无法读取，将保留本机已有的密钥值。';
    }
  } else {
    remoteSecrets = {};
  }
  const warnings = [];
  if (secretNotice) warnings.push(secretNotice);
  const errors = [];
  for (const rowId of Object.keys(remoteCfg.entries || {})) {
    const e = remoteCfg.entries[rowId];
    if (isPlainObject(e) && e.unsyncableReason) {
      errors.push({ rowId, code: 'unsyncable', message: `远程配置行 ${rowId} 含不可序列化内容，无法应用。` });
    }
  }
  // Two-phase: compute and pre-check every edit first; only touch rows when nothing failed.
  const edits = [];
  for (const rowId of Object.keys(remotePub).sort()) {
    const remoteEntry = remotePub[rowId];
    const localEntryPub = localPub[rowId]?.effective;
    const choices = normalizeChoiceMap(fieldChoices, rowId);
    if (mode === 'merge' && !Object.prototype.hasOwnProperty.call(localPub, rowId) && choices[''] === 'local') {
      // Remote-added row explicitly kept local: do not create the row on this machine.
      continue;
    }
    const desiredPublic = mode === 'merge'
      ? applyFieldChoicesForMerge(remoteEntry.effective, localEntryPub, rowId, fieldChoices)
      : deepClone(remoteEntry.effective);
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
        throw new SyncError('passphrase-required', '应用该配置需要远程加密的密钥值，请输入口令后重试。', { rowId, path: markerPath });
      }
      deleteAtPointer(desiredRaw, markerPath);
      warnings.push(`配置行 ${rowId} 的密钥字段 ${markerPath} 在两侧都不可用，已移除。`);
    }
    const row = rowById.get(rowId);
    if (!row) {
      errors.push({ rowId, code: 'missing-row', message: `当前 DSH 中没有配置行 ${rowId}，无法应用。` });
      continue;
    }
    edits.push({ rowId, row, remoteEntry, desiredRaw });
  }
  const keptEntries = [];
  const clears = [];
  for (const rowId of Object.keys(localPub).sort()) {
    if (Object.prototype.hasOwnProperty.call(remotePub, rowId)) continue;
    const choices = normalizeChoiceMap(fieldChoices, rowId);
    if (mode === 'merge' && choices[''] === 'local') {
      keptEntries.push(rowId);
      continue;
    }
    const row = rowById.get(rowId);
    if (!row) {
      errors.push({ rowId, code: 'missing-row', message: `缺少配置行 ${rowId}，无法移除本机配置覆盖。` });
      continue;
    }
    clears.push({ rowId, row });
  }
  if (errors.length > 0) return failResult({ mode, state: stateInfo.state, warnings, errors });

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
    return failResult({ mode, state: stateInfo.state, warnings, errors });
  }

  const mergedLocal = publicEntries(localCfg);
  for (const [rowId, entry] of Object.entries(appliedPublic)) {
    mergedLocal[rowId] = { rowId, moduleName: entry.moduleName, effective: entry.effective };
  }
  for (const rowId of clearedEntries) delete mergedLocal[rowId];
  settingsBase[BUILTIN_SOURCE_ID] = baselineSettingFromRemote(remoteCfg, localSnapshot, remoteSecrets, settingsBase[BUILTIN_SOURCE_ID]);
  if (clearedEntries.length > 0) {
    warnings.push(`远程已删除以下 DSH 内置配置行，已恢复默认：${clearedEntries.join(', ')}。`);
  }
  if (keptEntries.length > 0) {
    warnings.push(`已保留本机独有的 DSH 内置配置行：${keptEntries.join(', ')}。`);
  }
  return {
    ok: true,
    mode,
    state: stateInfo.state,
    appliedEntries: Object.keys(appliedPublic),
    clearedEntries,
    keptEntries,
    skipped: keptEntries,
    warnings,
    baselineUpdated: true,
    localHash: hashEntries(mergedLocal),
    remoteHash: hashEntries(remotePub),
  };
}

function acpBackupDir(ownDataDir, now) {
  const stamp = nowIso(now).replace(/[:.]/g, '-');
  return path.join(ownDataDir, 'backups', stamp, safeName(ACP_SOURCE_ID));
}

/**
 * Apply remote acp_settings overrides into ~/.dsh/storages/acp_settings.json.
 * The storage domain is memory-authoritative inside @miorin/dsh-acp-agents, so the write only
 * takes effect after a full DSH restart. Backup + hash check guard against overwriting fresh edits.
 */
export function applyAcpStorageSettings({
  sourceId = ACP_SOURCE_ID, dshHome, ownDataDir, localSnapshot, remoteSnapshot, baselineProfile,
  mode = 'remote', fieldChoices = {}, allowLocalOverwrite = false, passphrase = '', now = Date.now,
}) {
  const settingsBase = ensureSettingsBase(baselineProfile);
  const { localCfg, remoteCfg, state: stateInfo } = sourceStateOf({
    localSnapshot, remoteSnapshot, baselineProfile, sourceId,
  });
  if (stateInfo.unsyncable) {
    throw new SyncError('unsyncable', '本机 acp_settings.json 内容无法解析或包含不可同步的数据，已中止写入。');
  }
  if (stateInfo.state === 'conflict' && !allowLocalOverwrite) {
    throw new SyncError('conflict', '存储域设置存在冲突，需要显式选择保留本机、使用远程或合并。');
  }
  if (typeof dshHome !== 'string' || dshHome === '') throw new SyncError('invalid-context', '缺少 DSH home。');
  const target = acpStorageFile(dshHome);
  const rowId = getSettingSourceDef(ACP_SOURCE_ID).rowId;

  // Concurrency guard: the file must still match the snapshot we compared against.
  const storageMeta = localSnapshot?.settings?.[sourceId]?.storage;
  const hasMeta = isPlainObject(storageMeta) && (Object.prototype.hasOwnProperty.call(storageMeta, 'exists')
    || Object.prototype.hasOwnProperty.call(storageMeta, 'fileHash'));
  let currentText = null;
  let currentMissing = false;
  try {
    currentText = fs.readFileSync(target, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') currentMissing = true;
    else throw new SyncError('local-read-failed', `读取 acp_settings.json 失败：${err.message}`);
  }
  const currentHash = currentText === null ? null : sha256Bytes(Buffer.from(currentText, 'utf8'));
  if (hasMeta) {
    const expectedExists = !!storageMeta.exists;
    const expectedHash = typeof storageMeta.fileHash === 'string' ? storageMeta.fileHash : null;
    if ((currentMissing !== !expectedExists) || (expectedExists && currentHash !== expectedHash)) {
      throw new SyncError('local-changed', '本机 acp_settings.json 在对比后已被修改，请先刷新状态再重试，避免覆盖刚改动的内容。');
    }
  }
  if (stateInfo.state === 'local-changed' && mode !== 'merge' && !allowLocalOverwrite) {
    throw new SyncError('local-changed', '本机 acp_settings.json 已修改，请在差异中确认处理方式。');
  }
  let currentPayload = null;
  if (!currentMissing) {
    try {
      currentPayload = JSON.parse(currentText);
    } catch {
      throw new SyncError('corrupt-local', '本机 acp_settings.json 不是合法 JSON，已中止写入。');
    }
    if (!isPlainObject(currentPayload)) {
      throw new SyncError('corrupt-local', '本机 acp_settings.json 顶层不是对象，已中止写入。');
    }
    const readCurrent = readAcpOverrides(currentPayload);
    if (readCurrent.error) throw new SyncError('corrupt-local', `本机 acp_settings.json 格式不受支持：${readCurrent.error}`);
  }

  const localPub = publicEntries(localCfg);
  const remotePub = publicEntries(remoteCfg);
  const remoteHasConfig = Object.keys(remotePub).length > 0;
  const localRaw = localRawEntry(localCfg, rowId);
  const localPublicRow = localPub[rowId]?.effective;
  const choices = normalizeChoiceMap(fieldChoices, rowId);
  const warnings = [];

  let desiredRaw;
  let remoteSecrets = null;
  if (!remoteHasConfig) {
    const keepLocal = mode === 'merge' && choices[''] === 'local';
    desiredRaw = keepLocal && isPlainObject(localRaw) ? deepClone(localRaw) : {};
  } else {
    const remoteEntry = remotePub[rowId];
    if (!remoteEntry) {
      throw new SyncError('invalid-remote-setting', '远程 acp_settings 数据缺少 settings.overrides 项，无法应用。');
    }
    if (remoteCfg.secrets) {
      if (typeof passphrase === 'string' && passphrase !== '') {
        const payload = decryptEnvelope(remoteCfg.secrets, passphrase, settingsAad(sourceId));
        if (!isPlainObject(payload)) throw new SyncError('bad-passphrase', '密钥信封内容格式不正确。');
        remoteSecrets = payload;
      } else {
        warnings.push('未提供口令：远程加密的密钥值无法读取，将保留本机已有的密钥值。');
      }
    } else {
      remoteSecrets = {};
    }
    const desiredPublic = mode === 'merge'
      ? applyFieldChoicesForMerge(remoteEntry.effective, localPublicRow, rowId, fieldChoices)
      : deepClone(remoteEntry.effective);
    desiredRaw = deepClone(desiredPublic);
    const keepRemoteRowLocal = mode === 'merge' && !isPlainObject(localPublicRow) && choices[''] === 'local';
    if (keepRemoteRowLocal) {
      // Remote-added settings row explicitly kept local: keep the local state (usually absent).
      desiredRaw = isPlainObject(localRaw) ? deepClone(localRaw) : {};
    }
    for (const markerPath of (keepRemoteRowLocal ? [] : collectSecretMarkers(desiredPublic))) {
      const explicit = choices[markerPath];
      const localVal = localRaw ? getAtPointer(localRaw, markerPath) : { found: false };
      const hasLocalSecret = localVal.found && !isSecretMarker(localVal.value);
      const remoteVal = remoteSecrets && isPlainObject(remoteSecrets[rowId])
        ? getAtPointer(remoteSecrets[rowId], markerPath)
        : { found: false };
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
        throw new SyncError('passphrase-required', '应用该设置需要远程加密的密钥值，请输入口令后重试。', { rowId, path: markerPath });
      }
      deleteAtPointer(desiredRaw, markerPath);
      warnings.push(`设置项 ${markerPath} 在两侧都不可用，已移除。`);
    }
  }

  const nextPayload = writeAcpOverridesPayload(currentPayload, desiredRaw);
  let backupDir = null;
  if (!currentMissing) {
    backupDir = acpBackupDir(ownDataDir, now);
    fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, 'acp_settings.json'), currentText);
    fs.writeFileSync(path.join(backupDir, 'metadata.json'), `${JSON.stringify({
      source: sourceId,
      file: 'storages/acp_settings.json',
      timestamp: nowIso(now),
    }, null, 2)}\n`);
  }
  atomicWriteFile(target, `${JSON.stringify(nextPayload, null, 2)}\n`);
  settingsBase[sourceId] = remoteHasConfig
    ? baselineSettingFromRemote(remoteCfg, localSnapshot, remoteSecrets, settingsBase[sourceId])
    : { config: null };
  warnings.push('已写入 acp_settings.json，需要完全退出并重开 DSH 后生效；重启前请不要在 ACP Agents 设置面板保存，以免内存旧值覆盖。');
  return {
    ok: true,
    source: sourceId,
    mode,
    state: stateInfo.state,
    appliedEntries: remoteHasConfig ? [rowId] : [],
    skipped: [],
    warnings,
    backupDir,
    requiresRestart: true,
    restartRequired: true,
    baselineUpdated: true,
  };
}

export async function applySettingSource({
  sourceId, configEditor, dshHome, ownDataDir, localSnapshot, remoteSnapshot, baselineProfile,
  mode = 'remote', fieldChoices = {}, allowLocalOverwrite = false, passphrase = '', now = Date.now,
}) {
  const def = getSettingSourceDef(sourceId);
  if (!def) throw new SyncError('unknown-setting-source', `未知设置项：${String(sourceId)}`);
  if (def.kind === 'builtin') {
    return await applyBuiltinSettings({
      configEditor, localSnapshot, remoteSnapshot, baselineProfile, mode, fieldChoices, allowLocalOverwrite, passphrase,
    });
  }
  if (def.kind === 'storage') {
    return applyAcpStorageSettings({
      sourceId, dshHome, ownDataDir, localSnapshot, remoteSnapshot, baselineProfile,
      mode, fieldChoices, allowLocalOverwrite, passphrase, now,
    });
  }
  throw new SyncError('unsupported-setting-source', `暂不支持该设置类型：${def.kind}`);
}

export function keepLocalSetting({ remoteSnapshot, baselineProfile, sourceId }) {
  const settingsBase = ensureSettingsBase(baselineProfile);
  const def = getSettingSourceDef(sourceId);
  if (!def) throw new SyncError('unknown-setting-source', `未知设置项：${String(sourceId)}`);
  const remoteCfg = remoteSnapshot?.settings?.[sourceId] ?? null;
  const entry = baselineSettingFromRemote(remoteCfg, null, null, settingsBase[sourceId]);
  if (entry.configSecretsEnvHash) entry.configSecretsTag ??= null;
  settingsBase[sourceId] = entry;
  return {
    ok: true,
    source: sourceId,
    decision: 'local',
    config: { state: Object.keys(publicEntries(remoteCfg)).length > 0 ? 'equal' : 'none' },
    baselineUpdated: true,
  };
}