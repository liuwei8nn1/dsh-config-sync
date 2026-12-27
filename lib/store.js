// Remote snapshot layout (profiles/<profile>/...) and local state (baseline/device/last) I/O.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  SCHEMA_VERSION,
  PLUGINS_FILE,
  DATA_SECRETS_FILE,
} from './constants.js';
import {
  SyncError, safeName, sortKeysDeep, isPlainObject, isSafeRelPath, assertSafeRelPath,
} from './util.js';

// ---------------------------------------------------------------------------
// Basic JSON file I/O
// ---------------------------------------------------------------------------

export function atomicWriteFile(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`);
  try {
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, filePath);
  } catch (err) {
    try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
    throw err;
  }
}

export function jsonPretty(value) {
  return `${JSON.stringify(sortKeysDeep(value), null, 2)}\n`;
}

export function writeJsonFile(filePath, value) {
  atomicWriteFile(filePath, jsonPretty(value));
}

export function readJsonFile(filePath, fallback) {
  try {
    const text = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err && err.code === 'ENOENT') return fallback;
    return fallback;
  }
}

export function readJsonStrict(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw new SyncError('corrupt-remote', `远程快照 JSON 无法解析：${path.basename(filePath)}`);
  }
}

// ---------------------------------------------------------------------------
// Remote layout paths
// ---------------------------------------------------------------------------

export function profileDirInRepo(workdir, subdir, profileName) {
  return path.resolve(workdir, ...subdir.split('/'), 'profiles', profileName);
}

export function configRelPath(plugin) {
  return `configs/${safeName(plugin)}.json`;
}

export function dataDirRelPath(plugin) {
  return `data/${safeName(plugin)}`;
}

export const SETTINGS_DIR = 'settings';

export function settingRelPath(sourceId) {
  return `${SETTINGS_DIR}/${safeName(sourceId)}.json`;
}

// ---------------------------------------------------------------------------
// Building snapshot objects (pure)
// ---------------------------------------------------------------------------

/**
 * Build the public config file object for a plugin.
 * Entries with unsyncableReason are not uploaded.
 * Returns null when there is nothing to store.
 */
export function buildConfigFile({ plugin, pluginVersion, capturedAt, entries, secrets }) {
  const out = {};
  for (const rowId of Object.keys(entries || {}).sort()) {
    const entry = entries[rowId];
    if (!entry || entry.unsyncableReason) continue;
    if (!isPlainObject(entry.effective)) continue;
    out[rowId] = {
      rowId,
      moduleName: entry.moduleName,
      effective: entry.effective,
      secretPaths: Array.isArray(entry.secretPaths) ? [...entry.secretPaths].sort() : [],
    };
  }
  if (Object.keys(out).length === 0) return null;
  const file = {
    schemaVersion: SCHEMA_VERSION,
    plugin,
    pluginVersion: pluginVersion ?? null,
    capturedAt: capturedAt ?? null,
    entries: out,
  };
  if (secrets) file.secrets = secrets;
  return file;
}

/** Build the public settings file object for an independent setting source (builtin/storage). */
export function buildSettingFile({
  source, kind = null, labelKey = null, requiresRestart = false, capturedAt, entries, secrets,
}) {
  const out = {};
  for (const rowId of Object.keys(entries || {}).sort()) {
    const entry = entries[rowId];
    if (!entry || entry.unsyncableReason) continue;
    if (!isPlainObject(entry.effective)) continue;
    out[rowId] = {
      rowId,
      moduleName: entry.moduleName,
      effective: entry.effective,
      secretPaths: Array.isArray(entry.secretPaths) ? [...entry.secretPaths].sort() : [],
    };
  }
  if (Object.keys(out).length === 0) return null;
  const file = {
    schemaVersion: SCHEMA_VERSION,
    source,
    kind,
    labelKey,
    requiresRestart: !!requiresRestart,
    capturedAt: capturedAt ?? null,
    entries: out,
  };
  if (secrets) file.secrets = secrets;
  return file;
}

/**
 * Build the remote data tree for a plugin.
 * files: { [relPath]: { content: Buffer, size, kind, sha256 } } public files.
 * secretFiles: { [relPath]: { content: Buffer, size, kind } } only included when secretsEnvelope is provided.
 */
export function buildDataTree({ plugin, pluginVersion, capturedAt, files, secretFiles, secretsEnvelope }) {
  const manifestFiles = [];
  const blobs = {};
  for (const rel of Object.keys(files || {}).sort()) {
    const f = files[rel];
    assertSafeRelPath(rel);
    blobs[rel] = f.content;
    const meta = { path: rel, size: f.size, kind: f.kind || 'binary', sha256: f.sha256 };
    manifestFiles.push(meta);
  }
  if (secretsEnvelope) {
    for (const rel of Object.keys(secretFiles || {}).sort()) {
      const f = secretFiles[rel];
      assertSafeRelPath(rel);
      manifestFiles.push({ path: rel, size: f.size, kind: f.kind || 'binary', encrypted: true });
    }
  }
  manifestFiles.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  if (manifestFiles.length === 0) return null;
  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    plugin,
    pluginVersion: pluginVersion ?? null,
    capturedAt: capturedAt ?? null,
    files: manifestFiles,
  };
  if (secretsEnvelope) manifest.secretsFile = DATA_SECRETS_FILE;
  return { manifest, blobs, secretsEnvelope: secretsEnvelope || null };
}

// ---------------------------------------------------------------------------
// Writing a whole profile tree
// ---------------------------------------------------------------------------

function joinInside(root, relPosix) {
  if (!isSafeRelPath(relPosix)) throw new SyncError('unsafe-path', `非法相对路径：${relPosix}`);
  const target = path.resolve(root, ...relPosix.split('/'));
  const rel = path.relative(root, target);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) throw new SyncError('unsafe-path', `路径越界：${relPosix}`);
  return target;
}

/**
 * Write a complete remote profile tree.
 * tree = {
 *   pluginsFile: { schemaVersion, profile, capturedAt, device, dshVersion, plugins: [...] },
 *   configs: { [plugin]: fileObject },
 *   data: { [plugin]: { manifest, blobs, secretsEnvelope } },
 * }
 * The directory is expected to be freshly created/removed by the caller.
 */
export function writeProfileTree(profileDir, tree) {
  fs.mkdirSync(profileDir, { recursive: true });
  writeJsonFile(path.join(profileDir, PLUGINS_FILE), tree.pluginsFile);
  for (const plugin of Object.keys(tree.configs || {}).sort()) {
    const file = tree.configs[plugin];
    if (!file) continue;
    const target = joinInside(profileDir, configRelPath(plugin));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    writeJsonFile(target, file);
  }
  for (const plugin of Object.keys(tree.data || {}).sort()) {
    const d = tree.data[plugin];
    if (!d) continue;
    const dir = joinInside(profileDir, dataDirRelPath(plugin));
    fs.mkdirSync(dir, { recursive: true });
    writeJsonFile(path.join(dir, 'manifest.json'), d.manifest);
    if (d.secretsEnvelope) writeJsonFile(path.join(dir, DATA_SECRETS_FILE), d.secretsEnvelope);
    const filesRoot = path.join(dir, 'files');
    for (const rel of Object.keys(d.blobs || {}).sort()) {
      const target = joinInside(filesRoot, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, d.blobs[rel]);
    }
  }
  for (const source of Object.keys(tree.settings || {}).sort()) {
    const file = tree.settings[source];
    if (!file) continue;
    const target = joinInside(profileDir, settingRelPath(source));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    writeJsonFile(target, file);
  }
  return tree;
}

// ---------------------------------------------------------------------------
// Reading a profile tree
// ---------------------------------------------------------------------------

export const EMPTY_REMOTE = Object.freeze({
  exists: false,
  profile: null,
  capturedAt: null,
  device: null,
  dshVersion: null,
  plugins: [],
  configs: {},
  data: {},
  settings: {},
});

/**
 * Read <profileDir>/plugins.json, configs and data manifests.
 * Data file bytes are read on demand via readRemoteDataBlob(remote, plugin, relPath).
 * Returns an immutable-ish snapshot object (do not mutate during compare).
 */
export function readProfileTree(profileDir) {
  const pluginsFile = path.join(profileDir, PLUGINS_FILE);
  if (!fs.existsSync(pluginsFile)) {
    return { ...EMPTY_REMOTE, plugins: [], configs: {}, data: {} };
  }
  const pluginsJson = readJsonStrict(pluginsFile);
  if (!isPlainObject(pluginsJson) || !Array.isArray(pluginsJson.plugins)) {
    throw new SyncError('corrupt-remote', '远程 plugins.json 格式不正确');
  }
  const configs = {};
  const data = {};
  const names = new Set(pluginsJson.plugins.map((p) => p?.name));
  if (Array.isArray(pluginsJson.retainedPlugins)) {
    for (const name of pluginsJson.retainedPlugins) names.add(name);
  }
  for (const name of names) {
    if (typeof name !== 'string' || !name) continue;
    const cfgPath = joinInside(profileDir, configRelPath(name));
    if (fs.existsSync(cfgPath)) {
      const cfg = readJsonStrict(cfgPath);
      if (isPlainObject(cfg) && isPlainObject(cfg.entries)) {
        configs[name] = {
          schemaVersion: cfg.schemaVersion ?? SCHEMA_VERSION,
          plugin: name,
          pluginVersion: cfg.pluginVersion ?? null,
          capturedAt: cfg.capturedAt ?? null,
          entries: cfg.entries,
          secrets: cfg.secrets ?? null,
        };
      }
    }
    const dRel = dataDirRelPath(name);
    const dDir = joinInside(profileDir, dRel);
    const manifestPath = path.join(dDir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      const manifest = readJsonStrict(manifestPath);
      if (isPlainObject(manifest) && Array.isArray(manifest.files)) {
        const filesByPath = {};
        for (const meta of manifest.files) {
          if (!meta || typeof meta.path !== 'string' || !isSafeRelPath(meta.path)) continue;
          filesByPath[meta.path] = {
            path: meta.path,
            size: Number(meta.size) || 0,
            kind: meta.kind === 'text' ? 'text' : 'binary',
            ...(meta.encrypted ? { encrypted: true } : { sha256: meta.sha256 || null }),
          };
        }
        let secretsEnvelope = null;
        const envPath = path.join(dDir, 'secrets.enc.json');
        if (fs.existsSync(envPath)) {
          secretsEnvelope = readJsonStrict(envPath);
        }
        data[name] = {
          manifest: {
            schemaVersion: manifest.schemaVersion ?? SCHEMA_VERSION,
            plugin: name,
            pluginVersion: manifest.pluginVersion ?? null,
            capturedAt: manifest.capturedAt ?? null,
            files: manifest.files,
            ...(manifest.secretsFile ? { secretsFile: manifest.secretsFile } : {}),
          },
          filesByPath,
          dir: dDir,
          secretsEnvelope,
        };
      }
    }
  }
  const settings = {};
  const settingsDir = path.join(profileDir, SETTINGS_DIR);
  try {
    if (fs.statSync(settingsDir).isDirectory()) {
      const names = fs.readdirSync(settingsDir).filter((n) => n.endsWith('.json')).sort();
      for (const name of names) {
        const cfg = readJsonStrict(path.join(settingsDir, name));
        if (!isPlainObject(cfg) || typeof cfg.source !== 'string' || !isPlainObject(cfg.entries)) continue;
        settings[cfg.source] = {
          schemaVersion: cfg.schemaVersion ?? SCHEMA_VERSION,
          source: cfg.source,
          kind: cfg.kind ?? null,
          labelKey: cfg.labelKey ?? null,
          requiresRestart: !!cfg.requiresRestart,
          capturedAt: cfg.capturedAt ?? null,
          entries: cfg.entries,
          secrets: cfg.secrets ?? null,
        };
      }
    }
  } catch (err) {
    if (err && err.code !== 'ENOENT') throw err;
  }
  return {
    exists: true,
    // Older snapshots have no proof that an absent row/file was intentionally deleted.
    deletions: isPlainObject(pluginsJson.deletions) ? pluginsJson.deletions : {},
    profile: pluginsJson.profile ?? null,
    capturedAt: pluginsJson.capturedAt ?? null,
    device: pluginsJson.device ?? null,
    dshVersion: pluginsJson.dshVersion ?? null,
    plugins: pluginsJson.plugins.filter((p) => p && typeof p.name === 'string'),
    configs,
    data,
    settings,
  };
}

/** Read raw bytes of a public remote data file (returns null when missing/unsafe). */
export function readRemoteDataBlob(remoteDataEntry, relPath) {
  if (!remoteDataEntry || !isSafeRelPath(relPath)) return null;
  try {
    const target = joinInside(remoteDataEntry.dir, `files/${relPath}`);
    return fs.readFileSync(target);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Local state: device.json, baseline.json, last.json
// ---------------------------------------------------------------------------

export function stateDirOf(ownDataDir) {
  return path.join(ownDataDir, 'state');
}

export function ensureDevice(stateDir, { hostname = os.hostname() } = {}) {
  const file = path.join(stateDir, 'device.json');
  const existing = readJsonFile(file, null);
  if (existing && typeof existing.id === 'string' && existing.id !== '') {
    return { id: existing.id, name: typeof existing.name === 'string' && existing.name ? existing.name : hostname };
  }
  const device = { id: crypto.randomUUID(), name: hostname || 'device' };
  writeJsonFile(file, device);
  return device;
}

export function emptyBaseline() {
  return { schemaVersion: SCHEMA_VERSION, profiles: {} };
}

// Independent of the sync passphrase. This random key stays in the plugin's
// excluded local state and is never part of a device record or snapshot file.
export function ensureComparisonKey(stateDir) {
  const file = path.join(stateDir, 'comparison.key');
  fs.mkdirSync(stateDir, { recursive: true });
  if (!fs.existsSync(file)) {
    try { fs.writeFileSync(file, crypto.randomBytes(32), { flag: 'wx', mode: 0o600 }); }
    catch (err) { if (err.code !== 'EEXIST') throw err; }
  }
  const key = fs.readFileSync(file);
  if (key.length !== 32) throw new SyncError('local-read-failed', '本机密钥比较文件损坏，请检查 comparison.key。');
  return key;
}

export function readBaseline(stateDir) {
  const raw = readJsonFile(path.join(stateDir, 'baseline.json'), null);
  if (!isPlainObject(raw) || !isPlainObject(raw.profiles)) return emptyBaseline();
  return raw;
}

export function writeBaseline(stateDir, baseline) {
  writeJsonFile(path.join(stateDir, 'baseline.json'), baseline);
}

export function getProfileBaseline(baseline, profileName) {
  const p = baseline.profiles[profileName];
  if (isPlainObject(p) && isPlainObject(p.plugins)) return p;
  return null;
}

export function ensureProfileBaseline(baseline, profileName) {
  let p = baseline.profiles[profileName];
  if (!isPlainObject(p) || !isPlainObject(p.plugins)) {
    p = { plugins: {} };
    baseline.profiles[profileName] = p;
  }
  return p;
}

export function ensureBasePlugin(profileBase, name) {
  let entry = profileBase.plugins[name];
  if (!isPlainObject(entry)) {
    entry = { version: null, spec: null, enabled: null, config: null, data: null };
    profileBase.plugins[name] = entry;
  }
  return entry;
}

export function readLast(stateDir) {
  const raw = readJsonFile(path.join(stateDir, 'last.json'), null);
  return isPlainObject(raw) ? raw : {};
}

export function writeLast(stateDir, last) {
  writeJsonFile(path.join(stateDir, 'last.json'), last);
}

// ---------------------------------------------------------------------------
// Persisted checkbox selections: selections.json
// ---------------------------------------------------------------------------

export const SELECTION_SCOPES = Object.freeze(['apply', 'upload']);

export function cleanSelectionMap(raw) {
  const out = {};
  if (!isPlainObject(raw)) return out;
  for (const key of Object.keys(raw)) {
    if (typeof key !== 'string' || key === '' || key.length > 300) continue;
    const val = raw[key];
    if (!isPlainObject(val)) continue;
    const item = {};
    if (val.config === true) item.config = true;
    if (!key.startsWith('source:') && val.data === true) item.data = true;
    if (Object.keys(item).length > 0) out[key] = item;
  }
  return out;
}

export function readSelections(stateDir, profileName) {
  const empty = { apply: {}, upload: {} };
  const raw = readJsonFile(path.join(stateDir, 'selections.json'), null);
  if (!isPlainObject(raw) || !isPlainObject(raw.profiles)) return empty;
  const p = raw.profiles[profileName];
  if (!isPlainObject(p)) return empty;
  return {
    apply: cleanSelectionMap(p.apply),
    upload: cleanSelectionMap(p.upload),
  };
}

export function writeSelections(stateDir, profileName, scope, selections) {
  if (!SELECTION_SCOPES.includes(scope)) throw new SyncError('invalid-request', `未知的勾选范围：${scope}`);
  const file = path.join(stateDir, 'selections.json');
  const raw = readJsonFile(file, null);
  const profiles = isPlainObject(raw) && isPlainObject(raw.profiles) ? raw.profiles : {};
  const current = isPlainObject(profiles[profileName]) ? profiles[profileName] : {};
  const cleaned = cleanSelectionMap(selections);
  profiles[profileName] = { ...current, [scope]: cleaned };
  writeJsonFile(file, { schemaVersion: SCHEMA_VERSION, profiles });
  return cleaned;
}

// Encryption passphrase: local-only state, never part of profile snapshots or the Git repo.
export function readStoredPassphrase(stateDir) {
  const raw = readJsonFile(path.join(stateDir, 'passphrase.json'), null);
  return isPlainObject(raw) && typeof raw.passphrase === 'string' ? raw.passphrase : '';
}

export function writeStoredPassphrase(stateDir, passphrase) {
  const file = path.join(stateDir, 'passphrase.json');
  const value = typeof passphrase === 'string' ? passphrase : '';
  if (value === '') {
    try { fs.rmSync(file, { force: true }); } catch { /* ignore */ }
    return '';
  }
  atomicWriteFile(file, jsonPretty({ schemaVersion: SCHEMA_VERSION, passphrase: value }));
  try { fs.chmodSync(file, 0o600); } catch { /* best effort on platforms without POSIX modes */ }
  return value;
}
