// Capture local snapshot: installed third-party plugins, config overrides and plugin data directories.
import fs from 'node:fs';
import path from 'node:path';
import {
  DATA_LIMITS,
  RESERVED_HOME_DIRS,
  EXCLUDED_DATA_DIRS,
  EXCLUDED_DATA_FILES,
  EXCLUDED_DATA_EXTS,
  OFFICIAL_SCOPES,
  SELF_PACKAGE,
  SELF_DATA_DIR,
} from './constants.js';
import { sanitizeConfig, isSecretDataFile } from './secrets.js';
import { captureLocalSettings } from './settings.js';
import {
  SyncError, isPlainObject, isJsonSerializable, sha256Bytes, isAbsoluteFsPath, deepClone, nowIso,
  isJunctionLike,
} from './util.js';

// ---------------------------------------------------------------------------
// Plugin list
// ---------------------------------------------------------------------------

export function isOfficialPluginName(name) {
  if (typeof name !== 'string') return false;
  return OFFICIAL_SCOPES.some((prefix) => name.startsWith(prefix));
}

function readProfileDependencies(profileDir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(profileDir, 'package.json'), 'utf8'));
    if (isPlainObject(pkg.dependencies)) return pkg.dependencies;
  } catch { /* ignore missing/invalid */ }
  return {};
}

export function isLocalSpec(spec) {
  if (typeof spec !== 'string') return false;
  const s = spec.trim();
  if (s === '') return false;
  if (/^(link:|file:|workspace:|portal:|patch:)/i.test(s)) return true;
  if (isAbsoluteFsPath(s)) return true;
  if (/^[A-Za-z]:[\\/]/.test(s)) return true;
  if (s.startsWith('./') || s.startsWith('../') || s.startsWith('.\\') || s.startsWith('..\\')) return true;
  return false;
}

export function detectSourceKind(spec, bundleSource) {
  if (isLocalSpec(spec) || isLocalSpec(bundleSource)) return 'local';
  const s = typeof spec === 'string' ? spec : '';
  if (/^(github:|git\+|git@|ssh:\/\/|git:\/\/)/i.test(s)) return 'git';
  if (/\.git(?:#.*)?$/i.test(s)) return 'git';
  if (/^git@[^:]+:/i.test(s)) return 'git';
  return 'registry';
}

/**
 * List syncable third-party bundles plus local-only (path dependency) bundles.
 * Returns { plugins, localOnlyPlugins, bundlesByName, skipped }.
 */
export async function listLocalPlugins({ pluginManager, profileDir, selfName = SELF_PACKAGE } = {}) {
  const plugins = [];
  const localOnlyPlugins = [];
  const bundlesByName = {};
  let bundles = [];
  if (pluginManager && typeof pluginManager.listBundles === 'function') {
    bundles = await pluginManager.listBundles();
  }
  if (!Array.isArray(bundles)) bundles = [];
  const deps = readProfileDependencies(profileDir);

  for (const b of bundles) {
    if (!b || typeof b.name !== 'string' || b.name === '') continue;
    if (b.name === selfName || b.name === SELF_DATA_DIR) continue;
    if (b.installed !== true) continue;
    if (b.availability !== 'profile') continue;
    if (b.official === true) continue;
    if (isOfficialPluginName(b.name)) continue;

    const depSpec = typeof deps[b.name] === 'string' ? deps[b.name] : null;
    const bundleSource = typeof b.source === 'string' ? b.source : null;
    const version = typeof b.version === 'string' && b.version !== '' ? b.version : null;
    const spec = depSpec ?? bundleSource ?? (version ? `${b.name}@${version}` : b.name);
    const sourceKind = detectSourceKind(depSpec ?? spec, bundleSource);
    const enabled = b.enabled === true;

    if (sourceKind === 'local') {
      localOnlyPlugins.push({
        name: b.name,
        ...(version ? { version } : {}),
        spec,
        sourceKind: 'local',
        enabled,
        removable: b.removable !== false,
      });
      continue;
    }

    const rec = {
      name: b.name,
      ...(version ? { version } : {}),
      spec,
      sourceKind,
      enabled,
      removable: b.removable !== false,
    };
    plugins.push(rec);
    bundlesByName[b.name] = {
      name: b.name,
      version,
      removable: b.removable !== false,
      update: b.update ?? null,
      rows: Array.isArray(b.rows) ? b.rows : [],
      overrides: Array.isArray(b.overrides) ? b.overrides : [],
      meta: b.meta ?? null,
    };
  }
  return { plugins, localOnlyPlugins, bundlesByName };
}

/**
 * Public plugin list record for plugins.json (name, version?, spec, sourceKind, enabled).
 */
export function publicPluginListRecord(p) {
  const out = { name: p.name };
  if (typeof p.version === 'string' && p.version !== '') out.version = p.version;
  out.spec = p.spec ?? null;
  out.sourceKind = p.sourceKind ?? null;
  out.enabled = !!p.enabled;
  return out;
}

// ---------------------------------------------------------------------------
// Config capture
// ---------------------------------------------------------------------------

function entryBelongsToPlugin(plugin, bundleInfo, rowId, moduleName) {
  if (typeof moduleName === 'string' && moduleName !== '') {
    if (moduleName === plugin.name || moduleName.startsWith(`${plugin.name}/`)) return true;
  }
  if (!bundleInfo) return false;
  if (bundleInfo.overrides && bundleInfo.overrides.includes(rowId)) return true;
  if (Array.isArray(bundleInfo.rows)) {
    for (const r of bundleInfo.rows) {
      if (!r) continue;
      if (r.rowId === rowId || r.entryId === rowId) return true;
      if (r.patchId && r.patchId === rowId) return true;
    }
  }
  return false;
}

/**
 * Capture config overrides per plugin from configEditor.configuration().
 * Effective config is sanitized (secret values → marker); rawEffective stays host-side in memory only.
 */
export async function captureLocalConfigs({ configEditor, plugins = [], bundlesByName = {} } = {}) {
  const configs = {};
  if (!configEditor || typeof configEditor.configuration !== 'function') return configs;
  let rows;
  try {
    rows = await configEditor.configuration();
  } catch (err) {
    throw new SyncError('local-capture-failed', `读取本机配置失败：${err?.message || String(err)}`);
  }
  if (!Array.isArray(rows)) {
    throw new SyncError('local-capture-failed', '读取本机配置失败：配置编辑器返回了无效结果。');
  }

  for (const plugin of plugins) {
    const entries = {};
    const bundleInfo = bundlesByName[plugin.name] || null;
    for (const row of rows) {
      if (!row) continue;
      const entry = row.entry ?? row;
      const options = entry && entry.options ? entry.options : entry;
      if (!options || typeof options !== 'object') continue;
      const rowId = options.id;
      const moduleName = options.name;
      if (typeof rowId !== 'string' || rowId === '') continue;
      if (!entryBelongsToPlugin(plugin, bundleInfo, rowId, moduleName)) continue;

      const override = isPlainObject(row.override) ? row.override : {};
      // Only profile-level override rows belong to the user's syncable config.
      // `row.inherited` is the bundle/plugin default; treating it as local config would
      // upload defaults as if the user configured them and would mask plugins whose
      // settings UI writes to its own storage domain instead of profile config.
      const effectiveRaw = override;
      if (!isPlainObject(effectiveRaw) || Object.keys(effectiveRaw).length === 0) continue;

      if (!isJsonSerializable(effectiveRaw)) {
        entries[rowId] = {
          rowId,
          moduleName: typeof moduleName === 'string' ? moduleName : '',
          effective: null,
          secretPaths: [],
          unsyncableReason: '含不可序列化配置（如 !!js 表达式或函数），不同步',
        };
        continue;
      }
      const { effective, secretPaths, rawSecrets } = sanitizeConfig(effectiveRaw);
      entries[rowId] = {
        rowId,
        moduleName: typeof moduleName === 'string' ? moduleName : '',
        effective,
        secretPaths,
        rawEffective: deepClone(effectiveRaw),
        rawSecrets,
      };
    }
    const sorted = {};
    for (const id of Object.keys(entries).sort()) sorted[id] = entries[id];
    if (Object.keys(sorted).length > 0) configs[plugin.name] = { entries: sorted };
  }
  return configs;
}

// ---------------------------------------------------------------------------
// Data directory capture
// ---------------------------------------------------------------------------

export function detectTextBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) return true;
  if (buf.includes(0)) return false;
  try {
    const text = buf.toString('utf8');
    return Buffer.from(text, 'utf8').equals(buf);
  } catch {
    return false;
  }
}

function baseNameOf(pluginName) {
  const parts = String(pluginName).replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] || String(pluginName);
}

/** Find the data directory for a plugin under the DSH home. */
export function resolvePluginDataDir(dshHome, pluginName, ownDataDir = path.join(dshHome, SELF_DATA_DIR)) {
  const baseName = baseNameOf(pluginName);
  const candidates = [path.join(dshHome, baseName), path.join(dshHome, pluginName)];
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (path.resolve(ownDataDir) === resolved) continue;
    const rel = path.relative(path.resolve(dshHome), resolved);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) continue;
    if (RESERVED_HOME_DIRS.includes(rel.split(path.sep)[0])) continue;
    try {
      const st = fs.lstatSync(resolved);
      if (st.isDirectory() && !st.isSymbolicLink()) return resolved;
    } catch { /* try next */ }
  }
  return null;
}

/** Default target dir for writing plugin data (even when it does not exist yet). */
export function targetPluginDataDir(dshHome, pluginName) {
  const baseName = baseNameOf(pluginName);
  if (RESERVED_HOME_DIRS.includes(baseName)) {
    throw new Error(`保留目录不能作为插件数据目录：${baseName}`);
  }
  return path.join(dshHome, baseName);
}

/** Alias used by actions when writing remote data into a plugin data dir. */
export function primaryDataDir(dshHome, pluginName) {
  return targetPluginDataDir(dshHome, pluginName);
}

/**
 * Remove a plugin's own data directory after uninstall. Refuses self/own data, reserved
 * directories, paths outside DSH home, and any symlink/junction component.
 */
export function removePluginDataDir(dshHome, pluginName, ownDataDir = path.join(dshHome, SELF_DATA_DIR)) {
  if (typeof pluginName !== 'string' || pluginName === '') throw new SyncError('invalid-request', '缺少插件名。');
  if (pluginName === SELF_PACKAGE || pluginName === SELF_DATA_DIR) {
    throw new SyncError('not-removable', '不允许删除本插件的数据目录。');
  }
  const home = path.resolve(dshHome);
  const own = path.resolve(ownDataDir);
  const dir = resolvePluginDataDir(home, pluginName, own);
  if (!dir) return { removed: false, path: null };
  const resolved = path.resolve(dir);
  if (resolved === own) throw new SyncError('not-removable', '不允许删除本插件的数据目录。');
  const rel = path.relative(home, resolved);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new SyncError('unsafe-path', '插件数据目录不在 DSH 主目录内，已拒绝删除。');
  }
  const parts = rel.split(path.sep);
  if (RESERVED_HOME_DIRS.includes(parts[0])) {
    throw new SyncError('unsafe-path', `拒绝删除保留目录：${parts[0]}`);
  }
  let cur = home;
  for (const part of parts) {
    cur = path.join(cur, part);
    let st;
    try {
      st = fs.lstatSync(cur);
    } catch {
      return { removed: false, path: null };
    }
    if (st.isSymbolicLink() || isJunctionLike(cur) || !st.isDirectory()) {
      throw new SyncError('unsafe-path', '插件数据目录包含符号链接或不是目录，已拒绝删除。');
    }
  }
  try {
    fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch (err) {
    const code = err && err.code ? err.code : 'unknown';
    throw new SyncError('delete-data-failed', `删除本机数据目录失败（${code}）：${resolved}`);
  }
  return { removed: true, path: resolved };
}

function hasExcludedExt(name) {
  const lower = name.toLowerCase();
  return EXCLUDED_DATA_EXTS.some((ext) => lower.endsWith(ext));
}

/** Walk and collect the data files of one plugin. */
export async function capturePluginDataDir(dir, { syncSecrets = false } = {}) {
  const files = {};
  const secretFiles = {};
  const skipped = [];
  if (!dir) {
    return { present: false, dir: null, files, secretFiles, skipped, incomplete: false, counts: { files: 0, secretFiles: 0, totalBytes: 0 } };
  }
  let totalBytes = 0;
  let fileCount = 0;
  let aborted = false;
  let incomplete = false;

  const walk = (absDir, relPrefix) => {
    if (aborted) return;
    let dirents;
    try {
      dirents = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      incomplete = true;
      return;
    }
    dirents.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    // Do not recurse into any directory containing a .git directory or file.
    if (relPrefix !== '' && (() => { try { fs.lstatSync(path.join(absDir, '.git')); return true; } catch { return false; } })()) {
      skipped.push({ path: relPrefix, reason: 'contains-git' });
      return;
    }
    for (const d of dirents) {
      if (aborted) return;
      const name = d.name;
      const abs = path.join(absDir, name);
      const rel = relPrefix === '' ? name : `${relPrefix}/${name}`;
      let st;
      try {
        st = fs.lstatSync(abs);
      } catch {
        incomplete = true;
        continue;
      }
      if (st.isSymbolicLink()) {
        skipped.push({ path: rel, reason: 'symlink' });
        continue;
      }
      if (st.isDirectory()) {
        if (EXCLUDED_DATA_DIRS.includes(name)) continue;
        try {
          fs.lstatSync(path.join(abs, '.git'));
          skipped.push({ path: rel, reason: 'contains-git' });
          continue;
        } catch { /* no .git */ }
        walk(abs, rel);
        continue;
      }
      if (!st.isFile()) continue;
      if (EXCLUDED_DATA_FILES.includes(name) || hasExcludedExt(name)) continue;
      if (fileCount >= DATA_LIMITS.maxFiles) {
        aborted = true;
        incomplete = true;
        skipped.push({ path: rel, reason: 'max-files' });
        return;
      }
      if (st.size > DATA_LIMITS.maxFileBytes) {
        incomplete = true;
        skipped.push({ path: rel, reason: 'file-too-large', size: st.size });
        continue;
      }
      if (totalBytes + st.size > DATA_LIMITS.maxTotalBytes) {
        incomplete = true;
        skipped.push({ path: rel, reason: 'total-size-limit', size: st.size });
        continue;
      }
      let buf;
      try {
        buf = fs.readFileSync(abs);
      } catch {
        incomplete = true;
        skipped.push({ path: rel, reason: 'unreadable' });
        continue;
      }
      fileCount += 1;
      totalBytes += buf.length;
      const kind = buf.length <= DATA_LIMITS.maxTextBytes && detectTextBuffer(buf) ? 'text' : 'binary';
      const sha256 = sha256Bytes(buf);
      const meta = { size: buf.length, kind, sha256, content: buf };
      if (isSecretDataFile(rel, buf)) {
        // Secret files are kept host-side; they are omitted from public uploads and only ever encrypted.
        secretFiles[rel] = meta;
        if (!syncSecrets) skipped.push({ path: rel, reason: 'secret-omitted' });
      } else {
        files[rel] = meta;
      }
    }
  };

  try {
    const st = fs.lstatSync(dir);
    if (!st.isDirectory() || st.isSymbolicLink()) {
      return { present: false, dir: null, files, secretFiles, skipped, incomplete: false, counts: { files: 0, secretFiles: 0, totalBytes: 0 } };
    }
  } catch {
    return { present: false, dir, files, secretFiles, skipped, incomplete: true, counts: { files: 0, secretFiles: 0, totalBytes: 0 } };
  }
  walk(dir, '');
  const sortMap = (m) => {
    const out = {};
    for (const k of Object.keys(m).sort()) out[k] = m[k];
    return out;
  };
  const sortedFiles = sortMap(files);
  const sortedSecrets = sortMap(secretFiles);
  const hasAny = Object.keys(sortedFiles).length > 0 || Object.keys(sortedSecrets).length > 0;
  return {
    present: hasAny,
    dir,
    files: sortedFiles,
    secretFiles: sortedSecrets,
    skipped,
    incomplete,
    counts: {
      files: Object.keys(sortedFiles).length,
      secretFiles: Object.keys(sortedSecrets).length,
      totalBytes,
    },
  };
}

export async function captureLocalData({ dshHome, plugins = [], syncSecrets = false, ownDataDir } = {}) {
  const data = {};
  const own = ownDataDir || path.join(dshHome, SELF_DATA_DIR);
  for (const plugin of plugins) {
    const dir = resolvePluginDataDir(dshHome, plugin.name, own);
    if (!dir) continue;
    const captured = await capturePluginDataDir(dir, { syncSecrets });
    if (captured.present || captured.incomplete) data[plugin.name] = captured;
  }
  return data;
}

// ---------------------------------------------------------------------------
// Full local snapshot
// ---------------------------------------------------------------------------

export function publicPluginList(local) {
  return (local?.plugins || []).map(publicPluginListRecord);
}

function readDshVersion(profileDir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(profileDir, 'package.json'), 'utf8'));
    const deps = pkg.dependencies || {};
    const devDeps = pkg.devDependencies || {};
    const v = deps['@deepseek-ai/dsh'] ?? devDeps['@deepseek-ai/dsh'];
    if (typeof v === 'string' && v !== '' && !/^[~^<>=*]/.test(v)) return v;
    if (typeof pkg.dshVersion === 'string') return pkg.dshVersion;
  } catch { /* ignore */ }
  return null;
}

export async function captureLocalSnapshot({
  pluginManager,
  configEditor,
  profileContext,
  settings = {},
  device = null,
  now = Date.now,
} = {}) {
  const profileDir = profileContext?.dir || '';
  const dshHome = profileContext?.home || '';
  const listed = await listLocalPlugins({ pluginManager, profileDir });
  const configs = await captureLocalConfigs({
    configEditor,
    plugins: listed.plugins,
    bundlesByName: listed.bundlesByName,
  });
  const data = await captureLocalData({
    dshHome,
    plugins: listed.plugins,
    syncSecrets: !!settings.syncSecrets,
    ownDataDir: path.join(dshHome, SELF_DATA_DIR),
  });
  const settingSources = await captureLocalSettings({ configEditor, dshHome });
  return {
    profile: profileContext?.name || 'default',
    capturedAt: nowIso(now),
    device: device ? { id: device.id, name: device.name } : null,
    dshVersion: readDshVersion(profileDir),
    plugins: listed.plugins,
    localOnlyPlugins: listed.localOnlyPlugins,
    bundlesByName: listed.bundlesByName,
    configs,
    data,
    settings: settingSources,
  };
}

export { sanitizeConfig };
