import { SyncError, deepClone, deepEqual, isPlainObject, isJsonSerializable } from './util.js';
import { diffConfigs, localConfigSecretPayload, unavailableSecretArrays } from './compare.js';
import { mergeConfigEntry } from './config-merge.js';
import { getAtPointer, setAtPointer, deleteAtPointer } from './diff.js';
import { decryptEnvelope, collectSecretMarkers, isSecretMarker, sanitizeConfig } from './secrets.js';

// DSH re-reads the row inside editRow. Check the override before entering the
// editor and the current value again inside its serialized change callback.
export async function editConfigRow(editor, { row, rowId, desiredRaw }, localCfg) {
  const captured = localCfg?.entries?.[rowId];
  const expected = captured?.rawEffective ?? captured?.effective ?? {};
  const check = (actual, value) => {
    if (!deepEqual(actual, value)) throw new SyncError('local-changed', '配置已变化，请重新加载差异。', { rowId });
  };
  check(row.override ?? {}, expected);
  await editor.editRow(row.entry, (current, inherited) => {
    const base = isPlainObject(inherited) ? inherited : {};
    check(current, captured ? expected : base);
    return deepClone(desiredRaw ?? base);
  });
}

function arraySecretError() {
  throw new SyncError('array-secret-unavailable', '数组已变化且缺少远程密钥，无法安全匹配本机值。请保留本机数组或重新同步密钥。');
}

function containsSecretMarker(value) {
  if (isSecretMarker(value)) return true;
  if (Array.isArray(value)) return value.some(containsSecretMarker);
  if (isPlainObject(value)) return Object.values(value).some(containsSecretMarker);
  return false;
}

// Recompute the preview from the current snapshots, before any row or file is written.
function planMerge({ localCfg, remoteCfg, baseEntry, deleted, fieldChoices, fieldOverrides = {} }, remoteSecrets) {
  const { entries, unsyncable } = diffConfigs({
    localConfig: localCfg, remoteConfig: remoteCfg, baseConfig: baseEntry?.config,
    baselineKnown: baseEntry?.config !== undefined, deleted,
    localSecrets: remoteSecrets ? (localConfigSecretPayload(localCfg?.entries) || {}) : null,
    remoteSecrets,
  });
  if (unsyncable.length) throw new SyncError('unsyncable', '配置包含不可同步的内容，无法合并。');
  const invalid = () => { throw new SyncError('invalid-merge', '合并选择或结果修改无效，请重新查看差异。'); };
  if (!isPlainObject(fieldChoices) || !isPlainObject(fieldOverrides)) invalid();
  const plans = new Map();
  for (const entry of entries) {
    const choices = Object.hasOwn(fieldChoices, entry.rowId) ? fieldChoices[entry.rowId] : {};
    const overrides = Object.hasOwn(fieldOverrides, entry.rowId) ? fieldOverrides[entry.rowId] : {};
    if (!isPlainObject(choices) || !isPlainObject(overrides)) invalid();
    const { root, conflicts } = mergeConfigEntry(entry, choices);
    const allowed = new Set(conflicts.map(c => c.path));
    if (Object.keys(choices).some(p => !allowed.has(p) || !['local', 'remote'].includes(choices[p]))) invalid();
    if (conflicts.some(c => c.remoteBlocked && choices[c.path] === 'remote')) arraySecretError();

    const leaves = new Map();
    const collectLeaves = (node) => {
      if (node.children) node.children.forEach(collectLeaves);
      else leaves.set(node.path, node);
    };
    collectLeaves(root);
    const overridePaths = new Set();
    const overrideSecretPaths = new Set();
    for (const [path, override] of Object.entries(overrides)) {
      const node = leaves.get(path);
      if (!node || !isPlainObject(override)) invalid();
      const keys = Object.keys(override);
      if (keys.length !== 1) invalid();
      if (keys[0] === 'value') {
        if (!isJsonSerializable(override.value) || containsSecretMarker(override.value)) invalid();
        node.result = deepClone(override.value);
      } else if (keys[0] === 'remove' && override.remove === true) {
        node.result = undefined;
      } else {
        invalid();
      }
      if (!node.secret && node.result !== undefined) {
        const probe = node.key === undefined ? node.result : { [node.key]: node.result };
        const detected = sanitizeConfig(probe).secretPaths;
        const secretHit = node.path === ''
          ? detected.some(p => p !== '')
          : detected.some(p => p === node.path || p.startsWith(node.path + '/'));
        if (secretHit) overrideSecretPaths.add(node.path);
      }
      node.overridden = true;
      overridePaths.add(path);
    }
    let overridden = false;
    const recompute = (node) => {
      if (!node.children) {
        if (node.overridden) overridden = true;
        return node.result;
      }
      const out = {};
      for (const child of node.children) {
        const value = recompute(child);
        if (value !== undefined) out[child.key] = value;
      }
      node.result = out;
      return out;
    };
    recompute(root);
    if (conflicts.some(c => !c.side && !c.overridden)) throw new SyncError('unresolved-merge', '请先处理所有配置冲突。');
    plans.set(entry.rowId, { root, overridePaths, overrideSecretPaths, overridden });
  }
  if (Object.keys(fieldChoices).some(id => !plans.has(id))) invalid();
  if (Object.keys(fieldOverrides).some(id => !plans.has(id))) invalid();
  return plans;
}

export function prepareConfigApply(options) {
  const { remoteCfg, localCfg, passphrase, aad, mode } = options;
  const warnings = [];
  let remoteSecrets = {};
  if (remoteCfg?.secrets) {
    if (passphrase) {
      remoteSecrets = decryptEnvelope(remoteCfg.secrets, passphrase, aad);
      if (!isPlainObject(remoteSecrets)) throw new SyncError('bad-passphrase', '密钥信封内容格式不正确。');
    } else {
      remoteSecrets = null;
      warnings.push('未提供口令：远程加密的密钥值无法读取，将保留本机已有的密钥值。');
    }
  }
  const plans = mode === 'merge' ? planMerge(options, remoteSecrets) : new Map();
  const keepLocal = (id) => {
    const plan = plans.get(id);
    if (!plan) return mode === 'merge';
    if (plan.overridden) return false;
    const root = plan.root;
    if (root.side) return root.side === 'local';
    // A nested entry is "keep local" only when no node resolved to remote
    // (masked values cannot be compared directly to detect a secret-side choice).
    let choseRemote = false;
    const walk = (node) => {
      if (node.side === 'remote') { choseRemote = true; return; }
      node.children?.forEach(walk);
    };
    walk(root);
    return !choseRemote;
  };

  // With marker-only sync the local snapshot is the only source of secret
  // values. Tag just the values still present after applying edits and clears.
  const projected = { ...localCfg?.entries };
  function localTag(tagSecrets) {
    if (!tagSecrets) return localCfg?.secretTag;
    for (const id of Object.keys(projected)) {
      if (!remoteCfg?.entries?.[id] && !keepLocal(id)) delete projected[id];
    }
    const payload = localConfigSecretPayload(projected);
    return payload ? tagSecrets(payload) : undefined;
  }

  function unchanged(id, desired) {
    const entry = localCfg?.entries?.[id];
    return deepEqual(entry?.rawEffective ?? entry?.effective ?? {}, desired);
  }

  function resolveRow(rowId, remoteEntry) {
    const plan = plans.get(rowId);
    const root = plan?.root;
    const overridePaths = plan?.overridePaths || new Set();
    const overrideSecretPaths = plan?.overrideSecretPaths || new Set();
    for (const path of overrideSecretPaths) {
      warnings.push(`配置行 ${rowId} 的字段 ${path || '/'} 被识别为密钥，上传时会按密钥加密；本机配置按输入值保存。`);
    }
    const desired = deepClone(root ? root.result : remoteEntry.effective);
    const local = localCfg?.entries?.[rowId];
    const raw = local?.rawEffective ?? local?.effective;
    // Whole-side apply also passes through here, without a merge plan.
    if (unavailableSecretArrays(local?.effective, desired, remoteSecrets?.[rowId]).length) arraySecretError();
    const sources = new Map();
    function collect(node) {
      if (node.side) sources.set(node.path, node.side);
      node.children?.forEach(collect);
    }
    if (root) collect(root);
    const markerPaths = collectSecretMarkers(desired);
    for (const path of markerPaths) {
      if (overridePaths.has(path)) continue;
      const here = getAtPointer(raw, path);
      const there = getAtPointer(remoteSecrets?.[rowId], path);
      const hasLocal = here.found && !isSecretMarker(here.value);
      let parent = path;
      while (parent && !sources.has(parent)) parent = parent.slice(0, parent.lastIndexOf('/'));
      const preferLocal = mode === 'merge' && sources.get(parent) !== 'remote';
      if (hasLocal && (preferLocal || !there.found)) setAtPointer(desired, path, here.value);
      else if (there.found) setAtPointer(desired, path, there.value);
      else if (!remoteSecrets) {
        throw new SyncError('passphrase-required', '应用该配置需要远程加密的密钥值，请输入口令后重试。', { rowId, path });
      } else if (mode === 'merge') {
        throw new SyncError('missing-merge-secret', '缺少合并结果需要的密钥值，请检查密钥同步设置。', { rowId, path });
      } else {
        deleteAtPointer(desired, path);
        warnings.push(`配置行 ${rowId} 的密钥字段 ${path} 在两侧都不可用，已移除。`);
      }
    }
    const secretPaths = Array.from(new Set([...markerPaths, ...sanitizeConfig(desired).secretPaths])).sort();
    projected[rowId] = { rawEffective: desired, secretPaths };
    return desired;
  }
  return { remoteSecrets, warnings, keepLocal, resolveRow, unchanged, localTag };
}
