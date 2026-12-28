// Pure comparison logic: versions, plugin rows, 3-way config and per-file data states, diff building.
import {
  canonicalJson, deepEqual, isPlainObject, sha256Hex, sortKeysDeep, deepClone,
} from './util.js';
import { mergeConfigEntry } from './config-merge.js';
import { diffJson, getAtPointer, setAtPointer } from './diff.js';
import { envelopeFingerprint, collectSecretMarkers, isSecretMarker, sanitizeConfig } from './secrets.js';

// ---------------------------------------------------------------------------
// SemVer
// ---------------------------------------------------------------------------

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseSemver(version) {
  if (typeof version !== 'string') return null;
  const m = SEMVER_RE.exec(version.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ? m[4].split('.') : [],
  };
}

function comparePrerelease(a, b) {
  if (a.length === 0 && b.length === 0) return 0;
  if (a.length === 0) return 1; // release > prerelease
  if (b.length === 0) return -1;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    if (i >= a.length) return -1;
    if (i >= b.length) return 1;
    const x = a[i];
    const y = b[i];
    const xNum = /^\d+$/.test(x);
    const yNum = /^\d+$/.test(y);
    if (xNum && yNum) {
      const d = Number(x) - Number(y);
      if (d !== 0) return d < 0 ? -1 : 1;
    } else if (xNum && !yNum) {
      return -1;
    } else if (!xNum && yNum) {
      return 1;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return 0;
}

/** Returns -1, 0, 1 or null when either side is not SemVer. */
export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return null;
  for (const key of ['major', 'minor', 'patch']) {
    if (pa[key] !== pb[key]) return pa[key] < pb[key] ? -1 : 1;
  }
  return comparePrerelease(pa.prerelease, pb.prerelease);
}

/** local version vs remote version. */
export function compareVersions(localVersion, remoteVersion) {
  if (typeof localVersion !== 'string' || typeof remoteVersion !== 'string' || localVersion === '' || remoteVersion === '') {
    return 'unknown';
  }
  if (localVersion === remoteVersion) return 'equal';
  const cmp = compareSemver(localVersion, remoteVersion);
  if (cmp === null) return 'incomparable';
  if (cmp === 0) return 'equal';
  return cmp < 0 ? 'remote-newer' : 'local-newer';
}

export function versionsDiffer(localVersion, remoteVersion) {
  return typeof localVersion === 'string' && localVersion !== ''
    && typeof remoteVersion === 'string' && remoteVersion !== ''
    && localVersion !== remoteVersion;
}

// ---------------------------------------------------------------------------
// Config normalization
// ---------------------------------------------------------------------------

/** Normalize a config snapshot ({entries}) into public comparable entries. */
export function publicEntries(config) {
  const out = {};
  const entries = isPlainObject(config) && isPlainObject(config.entries) ? config.entries
    : (isPlainObject(config) ? config : {});
  for (const rowId of Object.keys(entries).sort()) {
    const e = entries[rowId];
    if (!isPlainObject(e) || e.unsyncableReason) continue;
    if (!isPlainObject(e.effective)) continue;
    out[rowId] = {
      rowId: e.rowId ?? rowId,
      moduleName: e.moduleName ?? '',
      effective: e.effective,
    };
  }
  return out;
}

/** Normalize a baseline config (already a map rowId -> {rowId,moduleName,effective} or null). */
export function baseEntries(baseConfig) {
  if (!isPlainObject(baseConfig)) return null;
  const entries = isPlainObject(baseConfig.entries) ? baseConfig.entries : baseConfig;
  const out = {};
  for (const rowId of Object.keys(entries).sort()) {
    const e = entries[rowId];
    if (!isPlainObject(e)) continue;
    if (!isPlainObject(e.effective)) continue;
    out[rowId] = {
      rowId: e.rowId ?? rowId,
      moduleName: e.moduleName ?? '',
      effective: e.effective,
    };
  }
  return out;
}

function unsyncableEntries(config) {
  const out = [];
  const entries = isPlainObject(config) && isPlainObject(config.entries) ? config.entries
    : (isPlainObject(config) ? config : {});
  for (const rowId of Object.keys(entries).sort()) {
    const e = entries[rowId];
    if (isPlainObject(e) && e.unsyncableReason) {
      out.push({ rowId: e.rowId ?? rowId, moduleName: e.moduleName ?? '', reason: e.unsyncableReason });
    }
  }
  return out;
}

export function hashEntries(entries) {
  return sha256Hex(canonicalJson(sortKeysDeep(entries || {})));
}

export function hashConfig(config) {
  return hashEntries(publicEntries(config));
}

function secretPathsOfConfig(config) {
  const out = {};
  const entries = isPlainObject(config) && isPlainObject(config.entries) ? config.entries
    : (isPlainObject(config) ? config : {});
  for (const rowId of Object.keys(entries).sort()) {
    const e = entries[rowId];
    if (isPlainObject(e) && Array.isArray(e.secretPaths)) out[rowId] = [...e.secretPaths];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Config state
// ---------------------------------------------------------------------------

// Snapshots read from disk always expose a deletion index, including legacy
// snapshots (empty index). In-memory callers may supply their own trusted state.
export function deletionPaths(remote, kind, name) {
  if (!remote?.deletions) return null;
  const paths = remote.deletions[kind]?.[name];
  return new Set(Array.isArray(paths) ? paths : []);
}

/**
 * Compute config comparison state.
 * @param {object} p
 * @param {object|null} p.localConfig {entries}
 * @param {object|null} p.remoteConfig {entries}
 * @param {object|null} p.baseEntries baseline public entries map or null
 * @param {string|null} p.localVersion
 * @param {string|null} p.remoteVersion
 * @param {object|null} p.resolution baseline configResolution record
 */
export function configStateFor({
  localConfig = null,
  remoteConfig = null,
  baseEntries: baseConfig = null,
  baselineKnown = undefined,
  localVersion = null,
  remoteVersion = null,
  resolution = null,
  baseEntry = null,
  deleted = null,
}) {
  const localPub = publicEntries(localConfig);
  const remotePub = publicEntries(remoteConfig);
  const localUnsync = unsyncableEntries(localConfig);
  const remoteUnsync = unsyncableEntries(remoteConfig);
  const L = canonicalJson(sortKeysDeep(localPub));
  const R = canonicalJson(sortKeysDeep(remotePub));
  const localHash = hashEntries(localPub);
  const remoteHash = hashEntries(remotePub);
  const localPresent = Object.keys(localPub).length > 0;
  const remotePresent = Object.keys(remotePub).length > 0;
  const hasLocal = localPresent || localUnsync.length > 0;
  const hasRemote = remotePresent || remoteUnsync.length > 0;
  const versionMismatch = versionsDiffer(localVersion, remoteVersion);
  const unsyncable = localUnsync.length > 0;

  const base = baseEntries(baseConfig);
  const basePresent = base !== null;
  // Baseline is "known" when the config aspect has been recorded (its config may legitimately be null).
  const baseKnown = typeof baselineKnown === 'boolean' ? baselineKnown : basePresent;

  let state;
  if (unsyncable) {
    state = 'unsyncable';
  } else if (!localPresent && !remotePresent) {
    state = 'none';
  } else if (L === R) {
    state = 'equal';
  } else if (baseKnown) {
    // Compare null-aware three-way: missing config is represented as null, same as a null baseline.
    const baseHasEntries = basePresent && Object.keys(base).length > 0;
    const B = baseHasEntries ? canonicalJson(sortKeysDeep(base)) : null;
    const Lc = localPresent ? L : null;
    const Rc = remotePresent ? R : null;
    if (Lc === B && Rc !== Lc) state = 'remote-changed';
    else if (Rc === B && Lc !== Rc) state = 'local-changed';
    else state = 'conflict';
  } else {
    state = 'conflict';
  }

  // Public JSON only contains markers. Compare the local secret against a
  // device-keyed baseline and the remote ciphertext against its last envelope.
  // Never infer that an old, unverified baseline matches a local secret.
  const oldEnv = baseEntry?.configSecretsEnvHash ?? null;
  const env = envelopeFingerprint(remoteConfig?.secrets);
  if (!unsyncable && (baseEntry?.configSecretsTag !== undefined || oldEnv || (env && localConfig?.secretTag))) {
    // A null tag records an explicit keep-local choice when no remote plaintext was available.
    const known = baseEntry?.configSecretsTag !== undefined;
    const localChanged = known && (localConfig?.secretTag ?? null) !== baseEntry.configSecretsTag;
    const remoteChanged = oldEnv !== env;
    if (!known && localConfig?.secretTag) {
      state = 'conflict';
    } else if (localChanged && remoteChanged) {
      state = 'conflict';
    } else if (localChanged || remoteChanged) {
      const side = localChanged ? 'local-changed' : 'remote-changed';
      if (state === 'equal' || state === 'none') state = side;
      else if (state !== side) state = 'conflict';
    }
  }

  if (state === 'remote-changed' && deleted && Object.keys(localPub).some((id) => !remotePub[id] && !deleted.has(id))) {
    state = 'conflict';
  }

  // Batch apply must not bypass a choice required by the structural preview.
  if (state === 'remote-changed' && L !== R) {
    const diff = diffConfigs({ localConfig, remoteConfig, baseConfig, baselineKnown: baseKnown, deleted });
    if (diff.unsyncable.length || diff.entries.some(e => mergeConfigEntry(e).conflicts.length)) state = 'conflict';
  }

  // Version mismatch forces a version-conflict whenever any config exists
  // (even if both sides look identical), unless a configResolution in the
  // baseline matches the current versions and both config hashes exactly.
  let forcedByVersion = false;
  let suppressed = false;
  if (!unsyncable && versionMismatch && (localPresent || remotePresent)) {
    const matchesResolution = isPlainObject(resolution)
      && (resolution.localVersion ?? null) === (localVersion ?? null)
      && (resolution.remoteVersion ?? null) === (remoteVersion ?? null)
      && resolution.localConfigHash === localHash
      && resolution.remoteConfigHash === remoteHash;
    if (matchesResolution) suppressed = true;
    else forcedByVersion = true;
  }
  if (forcedByVersion) state = 'version-conflict';

  return {
    state,
    hasLocal,
    hasRemote,
    presentLocal: localPresent,
    presentRemote: remotePresent,
    versionMismatch,
    forcedByVersion,
    suppressed,
    conflict: state === 'conflict' || state === 'version-conflict',
    unsyncable,
    counts: {
      localEntries: Object.keys(localPub).length,
      remoteEntries: Object.keys(remotePub).length,
      unsyncableEntries: localUnsync.length + remoteUnsync.length,
      secretPathsLocal: Object.values(secretPathsOfConfig(localConfig)).reduce((n, a) => n + a.length, 0),
      secretPathsRemote: Object.values(secretPathsOfConfig(remoteConfig)).reduce((n, a) => n + a.length, 0),
    },
    localHash,
    remoteHash,
    basePresent,
    unsyncableEntries: localUnsync,
  };
}

// ---------------------------------------------------------------------------
// Data state
// ---------------------------------------------------------------------------

export const FILE_STATUSES = Object.freeze([
  'equal', 'remote-only', 'local-only', 'remote-changed', 'local-changed',
  'conflict', 'remote-encrypted-locked', 'local-secret-omitted',
]);

/**
 * Three-way per-file state.
 * localFiles: { [path]: { sha256, size, kind, secret?, omitted? } }
 * remoteFiles: { [path]: { sha256?, size, kind, encrypted?, locked?, decryptedSha? } }
 * base: null | { [path]: sha256 }
 */
export function computeFileStates({ localFiles = {}, remoteFiles = {}, base = null, deleted = null } = {}) {
  const paths = Array.from(new Set([...Object.keys(localFiles), ...Object.keys(remoteFiles)])).sort();
  const files = {};
  const counts = {};
  const baseMap = isPlainObject(base) ? base : null;

  for (const p of paths) {
    const lm = localFiles[p] || null;
    const rm = remoteFiles[p] || null;
    let status;
    if (rm && rm.encrypted && (rm.locked || (!rm.decryptedSha && !rm.sha256))) {
      status = 'remote-encrypted-locked';
    } else {
      const lh = lm?.sha256 ?? null;
      const rh = rm ? (rm.decryptedSha ?? rm.sha256 ?? null) : null;
      const baseHas = baseMap !== null && Object.prototype.hasOwnProperty.call(baseMap, p)
        && baseMap[p] !== null && baseMap[p] !== undefined;
      if (lh !== null && rh !== null && lh === rh) {
        status = 'equal';
      } else if (baseHas) {
        const bh = baseMap[p];
        const lc = lh !== bh;
        const rc = rh !== bh;
        if (lc && rc) status = 'conflict';
        else if (lc) status = lm?.omitted && !rm ? 'local-secret-omitted' : 'local-changed';
        else if (rc) status = !rm && deleted && !deleted.has(p) ? 'conflict' : 'remote-changed';
        else status = 'conflict';
      } else if (lh !== null && rh !== null) {
        status = 'conflict';
      } else if (lh !== null && rh === null) {
        status = lm?.omitted ? 'local-secret-omitted' : 'local-only';
      } else if (lh === null && rh !== null) {
        status = 'remote-only';
      } else {
        status = 'conflict';
      }
    }
    files[p] = {
      path: p,
      status,
      local: lm,
      remote: rm,
    };
    counts[status] = (counts[status] || 0) + 1;
  }
  return { files, counts };
}

export function aggregateDataState(files) {
  const list = Object.values(files || {});
  if (list.length === 0) return 'none';
  const has = (s) => list.some((f) => f.status === s);
  if (has('conflict')) return 'conflict';
  if (has('remote-encrypted-locked')) return 'needs-passphrase';
  const remoteChanged = has('remote-only') || has('remote-changed');
  const localChanged = has('local-only') || has('local-changed') || has('local-secret-omitted');
  if (remoteChanged && localChanged) return 'diverged';
  if (remoteChanged) return 'remote-changed';
  if (localChanged) return 'local-changed';
  return 'equal';
}

/** Build the local file map from a local data snapshot. */
export function localFileMap(localData, encryptionEnabled) {
  const out = {};
  if (!isPlainObject(localData)) return out;
  const publicFiles = isPlainObject(localData.files) ? localData.files : {};
  for (const [p, meta] of Object.entries(publicFiles)) {
    out[p] = {
      sha256: meta.sha256,
      size: meta.size ?? 0,
      kind: meta.kind === 'text' ? 'text' : 'binary',
    };
  }
  const secretFiles = isPlainObject(localData.secretFiles) ? localData.secretFiles : {};
  for (const [p, meta] of Object.entries(secretFiles)) {
    out[p] = {
      sha256: meta.sha256 ?? null,
      size: meta.size ?? 0,
      kind: meta.kind === 'text' ? 'text' : 'binary',
      secret: true,
      omitted: !encryptionEnabled,
    };
  }
  // Secret files detected during capture but omitted before hashing (defensive).
  for (const p of Array.isArray(localData.secretOmitted) ? localData.secretOmitted : []) {
    if (!out[p]) out[p] = { sha256: null, size: 0, kind: 'binary', secret: true, omitted: true };
  }
  return out;
}

/** Build the remote file map from a remote data entry, optionally with decrypted secrets ({ [path]: { sha256 } }). */
export function remoteFileMap(remoteData, decryptedSecrets = null) {
  const out = {};
  if (!isPlainObject(remoteData)) return out;
  const map = isPlainObject(remoteData.filesByPath)
    ? remoteData.filesByPath
    : (Array.isArray(remoteData.manifest?.files)
      ? Object.fromEntries(remoteData.manifest.files.map((f) => [f.path, f]))
      : {});
  for (const [p, meta] of Object.entries(map)) {
    if (meta.encrypted) {
      const dec = decryptedSecrets && decryptedSecrets[p];
      out[p] = {
        size: meta.size ?? 0,
        kind: meta.kind === 'text' ? 'text' : 'binary',
        encrypted: true,
        locked: !dec,
        ...(dec && dec.sha256 ? { decryptedSha: dec.sha256 } : {}),
      };
    } else {
      out[p] = {
        sha256: meta.sha256 ?? null,
        size: meta.size ?? 0,
        kind: meta.kind === 'text' ? 'text' : 'binary',
      };
    }
  }
  return out;
}

export function dataStateFor({ localData, remoteData, baseData, deleted = null, encryptionEnabled = true, decryptedSecrets = null }) {
  const localFiles = localFileMap(localData, encryptionEnabled);
  const remoteFiles = remoteFileMap(remoteData, decryptedSecrets);
  const { files, counts } = computeFileStates({ localFiles, remoteFiles, base: baseData ?? null, deleted });
  const state = aggregateDataState(files);
  const secretOmitted = Object.values(files).filter((f) => f.status === 'local-secret-omitted').map((f) => f.path);
  return {
    state,
    files,
    counts,
    presentLocal: Object.keys(localFiles).length > 0,
    presentRemote: Object.keys(remoteFiles).length > 0,
    secretsOmitted: secretOmitted.length,
    secretsOmittedPaths: secretOmitted,
    conflict: state === 'conflict',
  };
}

// ---------------------------------------------------------------------------
// Plugin rows
// ---------------------------------------------------------------------------

function publicPluginRecord(p) {
  if (!p) return null;
  const out = {
    version: typeof p.version === 'string' && p.version !== '' ? p.version : null,
    enabled: !!p.enabled,
    spec: typeof p.spec === 'string' ? p.spec : null,
    sourceKind: typeof p.sourceKind === 'string' ? p.sourceKind : null,
  };
  return out;
}

/**
 * Compare local & remote snapshots into UI rows.
 * local: { plugins, localOnlyPlugins?, configs, data }
 * remote: { plugins, configs, data }
 * baselineProfile: profile baseline object ({plugins}) or null
 */
export function comparePlugins({ local, remote, baselineProfile = null, encryptionEnabled = true }) {
  const localMap = new Map((local?.plugins || []).map((p) => [p.name, p]));
  const remoteMap = new Map((remote?.plugins || []).map((p) => [p.name, p]));
  const localPathMap = new Map((local?.localOnlyPlugins || []).map((p) => [p.name, p]));
  const basePlugins = isPlainObject(baselineProfile?.plugins) ? baselineProfile.plugins : {};
  const names = Array.from(new Set([...localMap.keys(), ...remoteMap.keys(), ...localPathMap.keys()])).sort();
  const rows = [];

  for (const name of names) {
    const isLocalPath = localPathMap.has(name);
    const lp = localMap.get(name) || null;
    const rp = isLocalPath ? null : (remoteMap.get(name) || null);
    const baseEntry = isPlainObject(basePlugins[name]) ? basePlugins[name] : null;

    if (isLocalPath) {
      const p = localPathMap.get(name);
      rows.push({
        name,
        localOnly: true,
        localPathOnly: true,
        local: { ...publicPluginRecord(p), removable: !!p.removable },
        remote: null,
        versionCompare: 'unknown',
        versionMismatch: false,
        enabledMismatch: false,
        removable: !!p.removable,
        actions: {
          install: false, remove: false, upgrade: false, setEnabled: false,
          applyConfig: false, applyData: false, resolveVersion: false,
        },
        config: { ...configStateFor({}), state: 'none', forcedByVersion: false, versionMismatch: false, conflict: false },
        data: { ...dataStateFor({}), state: 'none', files: {}, conflict: false },
      });
      continue;
    }

    const remotePublic = publicPluginRecord(rp);
    const localPublic = publicPluginRecord(lp);
    const versionCompare = lp && rp ? compareVersions(lp.version, rp.version) : 'unknown';
    const versionMismatch = !!(lp && rp) && versionsDiffer(lp.version, rp.version);
    const enabledMismatch = !!(lp && rp) && !!lp.enabled !== !!rp.enabled;

    // Installed locally but absent from the remote plugin list is not proof of a remote deletion: plugin
    // lists are uploaded as a device-local full snapshot. Compare against an empty baseline so these
    // differences surface as local-changed and are never auto-applied over local config/data.
    const remoteMissingForLocal = !!lp && !rp;
    const localConfig = lp ? (local?.configs?.[name] ?? null) : null;
    const remoteConfig = rp ? (remote?.configs?.[name] ?? null) : null;
    const baseConfig = baseEntry?.config ?? null;
    const cfg = configStateFor({
      localConfig,
      remoteConfig,
      baseEntry: remoteMissingForLocal ? null : baseEntry,
      deleted: deletionPaths(remote, 'configs', name),
      baseEntries: remoteMissingForLocal ? null : baseConfig,
      baselineKnown: remoteMissingForLocal || baseEntry?.config !== undefined,
      localVersion: lp?.version ?? null,
      remoteVersion: rp?.version ?? null,
      resolution: baseEntry?.configResolution ?? null,
    });

    const localData = lp ? (local?.data?.[name] ?? null) : null;
    const remoteData = rp ? (remote?.data?.[name] ?? null) : null;
    const baseData = baseEntry?.data ?? null;
    const data = dataStateFor({
      localData,
      remoteData,
      deleted: deletionPaths(remote, 'data', name),
      baseData: remoteMissingForLocal ? null : baseData,
      encryptionEnabled,
    });

    const localOnlyRow = !!lp && !rp;
    const remoteOnlyRow = !lp && !!rp;
    const both = !!lp && !!rp;

    const actions = {
      install: remoteOnlyRow,
      remove: localOnlyRow && lp?.removable !== false && lp?.sourceKind !== 'local',
      upgrade: both && versionCompare === 'remote-newer',
      setEnabled: both && enabledMismatch,
      applyConfig: both && cfg.state === 'remote-changed',
      applyData: both && (data.state === 'remote-changed' || data.state === 'diverged'),
      resolveVersion: cfg.forcedByVersion,
    };

    rows.push({
      name,
      localOnly: false,
      localPathOnly: false,
      local: localPublic,
      remote: remotePublic,
      versionCompare,
      versionMismatch,
      enabledMismatch,
      removable: !!lp?.removable,
      actions,
      config: cfg,
      data,
    });
  }

  const summary = {
    total: rows.length,
    conflicts: rows.filter((r) => r.config.conflict || r.data.conflict).length,
    configConflicts: rows.filter((r) => r.config.conflict).length,
    dataConflicts: rows.filter((r) => r.data.conflict).length,
    versionConflicts: rows.filter((r) => r.config.state === 'version-conflict').length,
    updatable: rows.filter((r) => r.actions.upgrade).length,
    remoteOnly: rows.filter((r) => !r.local && !!r.remote && !r.localOnly).length,
    localOnly: rows.filter((r) => !!r.local && !r.remote && !r.localPathOnly).length,
    localPathOnly: rows.filter((r) => r.localPathOnly).length,
    enabledMismatch: rows.filter((r) => r.enabledMismatch).length,
    configRemoteChanged: rows.filter((r) => r.config.state === 'remote-changed').length,
    dataRemoteChanged: rows.filter((r) => r.data.state === 'remote-changed' || r.data.state === 'diverged').length,
  };

  return { rows, summary };
}

// ---------------------------------------------------------------------------
// Config diff details
// ---------------------------------------------------------------------------

// A pointer into a changed array cannot identify the old item after an insert,
// deletion or reorder. Only a value supplied with the remote array is safe.
export function unavailableSecretArrays(local, remote, remoteSecrets) {
  const blocked = new Set();
  const checked = new Set();
  for (const path of collectSecretMarkers(remote)) {
    if (getAtPointer(remoteSecrets, path).found) continue;
    let parent = path;
    while (parent) {
      parent = parent.slice(0, parent.lastIndexOf('/'));
      if (checked.has(parent)) break;
      checked.add(parent);
      const value = getAtPointer(remote, parent).value;
      if (Array.isArray(value) && !deepEqual(value, getAtPointer(local, parent).value)) blocked.add(parent);
    }
  }
  return [...blocked];
}

/**
 * Build per-field config diffs using public (sanitized) values only.
 * When localSecrets/remoteSecrets payloads are supplied (already decrypted in memory, never echoed),
 * secret value differences are appended as masked diff rows so field choices can still target them.
 */
export function diffConfigs({
  localConfig = null, remoteConfig = null, baseConfig = null, baselineKnown = baseConfig != null, deleted = null,
  localSecrets = null, remoteSecrets = null,
}) {
  const local = publicEntries(localConfig);
  const remote = publicEntries(remoteConfig);
  const base = baseEntries(baseConfig);
  const ls = isPlainObject(localSecrets) ? localSecrets : {};
  const rs = isPlainObject(remoteSecrets) ? remoteSecrets : {};
  const secretComparable = isPlainObject(localSecrets) && isPlainObject(remoteSecrets);
  const rowIds = Array.from(new Set([
    ...Object.keys(local), ...Object.keys(remote), ...(base ? Object.keys(base) : []),
  ])).sort();
  const entries = [];
  for (const rowId of rowIds) {
    const l = local[rowId];
    const r = remote[rowId];
    const b = baselineKnown && base ? base[rowId] : undefined;
    const baseEffective = b ? sanitizeConfig(b.effective).effective : null;
    const diffs = diffJson(
      l ? l.effective : undefined,
      r ? r.effective : undefined,
      baseEffective ?? undefined,
    );
    let hasSecretDiff = false;
    if (secretComparable && l && r) {
      // Compare at marker boundaries. Never expose paths inside a secret object.
      for (const path of collectSecretMarkers(l.effective)) {
        if (!isSecretMarker(getAtPointer(r.effective, path).value)) continue;
        const left = getAtPointer(ls[rowId], path);
        const right = getAtPointer(rs[rowId], path);
        if (!left.found || !right.found || deepEqual(left.value, right.value)) continue;
        hasSecretDiff = true;
        diffs.push({ path, kind: 'changed', local: { $dshSyncSecret: true }, remote: { $dshSyncSecret: true }, secret: true });
      }
    }
    if (diffs.length === 0) continue;
    diffs.sort((a, b2) => (a.path < b2.path ? -1 : a.path > b2.path ? 1 : 0));
    entries.push({
      rowId,
      moduleName: l?.moduleName || r?.moduleName || b?.moduleName || '',
      baselineKnown, basePresent: !!b, baseEffective,
      blockedArrays: unavailableSecretArrays(l?.effective, r?.effective, rs[rowId]),
      confirmDeletion: !!(l && !r && b && deleted && !deleted.has(rowId)),
      localPresent: !!l,
      remotePresent: !!r,
      localEffective: l ? deepClone(l.effective) : null,
      remoteEffective: r ? deepClone(r.effective) : null,
      diffs,
      ...(hasSecretDiff ? { hasSecretDiff: true } : {}),
    });
  }
  const unsyncable = [
    ...unsyncableEntries(localConfig).map((e) => ({ ...e, side: 'local' })),
    ...unsyncableEntries(remoteConfig).map((e) => ({ ...e, side: 'remote' })),
  ];
  return {
    baselineKnown,
    entries,
    unsyncable,
    secretPaths: {
      local: secretPathsOfConfig(localConfig),
      remote: secretPathsOfConfig(remoteConfig),
    },
  };
}

/**
 * Extract the local config secret payload (secret paths only, plaintext) for
 * comparing against the remote decrypted secrets. Shared by /diff and apply so
 * both sides compute identical secret diffs.
 */
export function localConfigSecretPayload(entries) {
  const payload = {};
  for (const rowId of Object.keys(entries || {}).sort()) {
    const entry = entries[rowId];
    if (!isPlainObject(entry)) continue;
    const raw = isPlainObject(entry.rawEffective) ? entry.rawEffective : null;
    if (!raw) continue;
    const paths = new Set();
    if (Array.isArray(entry.secretPaths)) for (const p of entry.secretPaths) paths.add(p);
    // Include markers detected in raw as a fallback for snapshots without secretPaths.
    for (const p of collectSecretMarkers(sanitizeConfig(raw).effective)) paths.add(p);
    if (paths.size === 0) continue;
    const rowObj = {};
    let count = 0;
    for (const pointer of Array.from(paths).sort()) {
      const got = getAtPointer(raw, pointer);
      if (!got.found) continue;
      setAtPointer(rowObj, pointer, got.value);
      count += 1;
    }
    if (count > 0) payload[rowId] = rowObj;
  }
  return Object.keys(payload).length > 0 ? payload : null;
}

export { deepEqual };
