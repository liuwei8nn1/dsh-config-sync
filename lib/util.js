// Generic helpers: errors, canonical JSON, hashing, settings validation, safe paths, mutex.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEYS,
  PLUGIN_NAME,
} from './constants.js';

/** Error with a stable machine-readable code and HTTP status. */
export class SyncError extends Error {
  constructor(code, message, details, status) {
    super(message || code);
    this.name = 'SyncError';
    this.code = code;
    this.details = details;
    this.status = status;
  }
}

export function toSyncError(err, fallbackCode = 'internal-error') {
  if (err instanceof SyncError) return err;
  const message = err && typeof err.message === 'string' ? err.message : String(err);
  return new SyncError(fallbackCode, message);
}

export function errorToWire(err) {
  const e = toSyncError(err);
  const out = { code: e.code, message: e.message };
  if (e.details !== undefined) out.details = e.details;
  return out;
}

export function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(deepClone);
  const out = {};
  for (const key of Object.keys(value)) out[key] = deepClone(value[key]);
  return out;
}

export function deepEqual(a, b) {
  return canonicalJson(a) === canonicalJson(b);
}

/** Deterministic JSON: object keys sorted, undefined members omitted like JSON.stringify. */
export function canonicalJson(value) {
  const normalize = (v) => {
    if (v === null) return null;
    if (Array.isArray(v)) return v.map((item) => (item === undefined || typeof item === 'function' || typeof item === 'symbol' ? null : normalize(item)));
    if (typeof v === 'object') {
      const out = {};
      for (const key of Object.keys(v).sort()) {
        const item = v[key];
        if (item === undefined || typeof item === 'function' || typeof item === 'symbol') continue;
        out[key] = normalize(item);
      }
      return out;
    }
    if (typeof v === 'number' && !Number.isFinite(v)) return null;
    return v;
  };
  return JSON.stringify(normalize(value));
}

export function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortKeysDeep(value[key]);
    return out;
  }
  return value;
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function sha256Bytes(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function shortHash(input, length = 8) {
  return sha256Hex(String(input)).slice(0, length);
}

/** Deterministic, readable and filesystem-safe directory name for a plugin package name. */
export function safeName(plugin) {
  const raw = String(plugin);
  let readable = raw.startsWith('@') ? raw.slice(1) : raw;
  readable = readable.replace(/\//g, '__').replace(/[^A-Za-z0-9._-]/g, '_');
  if (readable.length > 60) readable = readable.slice(0, 60);
  if (readable === '' || readable === '.' || readable === '..') readable = 'plugin';
  return `${readable}-${shortHash(raw, 8)}`;
}

export function nowIso(now = Date.now) {
  return new Date(typeof now === 'function' ? now() : now).toISOString();
}

export function randomId() {
  return crypto.randomUUID();
}

/** Returns true when every leaf is JSON-serializable (no functions, symbols, bigints, undefined, non-plain objects or cycles). */
export function isJsonSerializable(value, seen = new Set()) {
  if (value === null) return true;
  const t = typeof value;
  if (t === 'string' || t === 'boolean') return true;
  if (t === 'number') return Number.isFinite(value);
  if (t !== 'object') return false;
  if (seen.has(value)) return false;
  seen.add(value);
  try {
    if (Array.isArray(value)) return value.every((item) => isJsonSerializable(item, seen));
    if (!isPlainObject(value)) return false;
    return Object.keys(value).every((key) => isJsonSerializable(value[key], seen));
  } finally {
    seen.delete(value);
  }
}

export function isAbsoluteFsPath(p) {
  if (typeof p !== 'string' || p === '') return false;
  if (p.startsWith('/')) return true;
  if (/^[A-Za-z]:[\\/]/.test(p)) return true;
  if (/^\\\\[^\\]+\\[^\\]+/.test(p)) return true;
  return false;
}

/** Expand a leading ~ (or ~/) using the supplied home directory. */
export function expandHome(p, home) {
  if (typeof p !== 'string') return p;
  if (p === '~') return home;
  if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(home, p.slice(2));
  return p;
}

// ---------------------------------------------------------------------------
// Settings validation
// ---------------------------------------------------------------------------

const GIT_SSH_SCP = /^git@[A-Za-z0-9][A-Za-z0-9._-]*:[^\s]+$/;
const GIT_SSH_URL = /^ssh:\/\/[^\s]+$/;

export function isValidSshGitUrl(url) {
  if (typeof url !== 'string') return false;
  if (url.length === 0 || url.length > 2048) return false;
  if (url.startsWith('-') || /\s/.test(url) || /[\0\r\n]/.test(url)) return false;
  if (!GIT_SSH_SCP.test(url) && !GIT_SSH_URL.test(url)) return false;
  if (url.startsWith('ssh://')) {
    // ssh://[user@]host[:port]/path
    if (!/^ssh:\/\/[A-Za-z0-9._@:-]+\/[^\s]+$/.test(url)) return false;
    if (!url.includes('/')) return false;
  }
  return true;
}

export function validateGitUrl(url) {
  if (!isValidSshGitUrl(url)) {
    throw new SyncError('invalid-settings', 'gitUrl 必须是 SSH 形式的 Git 地址（git@host:path 或 ssh://…），不允许 http/https/file/本地路径、前导 - 或空白字符。');
  }
  return url;
}

/** Only for the lower-level git library; settings never accept these. */
export function assertSafeGitArg(url) {
  if (typeof url !== 'string' || url.trim() === '' || url.startsWith('-') || /[\s\0]/.test(url)) {
    throw new SyncError('invalid-git-url', '无效的 Git 地址');
  }
  return url;
}

export function isValidBranch(branch) {
  if (typeof branch !== 'string' || branch.length === 0 || branch.length > 200) return false;
  if (branch.startsWith('-') || branch.startsWith('/') || branch.endsWith('/') || branch.endsWith('.')) return false;
  if (branch.endsWith('.lock')) return false;
  if (branch.includes('..') || branch.includes('//') || branch.includes('@{')) return false;
  if (/[\s~^:?*[\\\0\x7f]/.test(branch)) return false;
  if (!/^[A-Za-z0-9._/-]+$/.test(branch)) return false;
  const parts = branch.split('/');
  for (const part of parts) {
    if (part === '' || part === '.' || part === '..') return false;
    if (part.startsWith('.') && part !== '.') return false;
    if (part.endsWith('.lock')) return false;
  }
  return true;
}

export function validateBranch(branch) {
  if (!isValidBranch(branch)) {
    throw new SyncError('invalid-settings', 'branch 必须是合法的 Git 分支名（不含空白、..、~^:?*[\\，不以 / 开头/结尾，不以 .lock 或 . 结尾）。');
  }
  return branch;
}

const SUBDIR_SEGMENT = /^[A-Za-z0-9._@-]+$/;

export function validateSubdir(subdir) {
  if (typeof subdir !== 'string' || subdir.length === 0 || subdir.length > 200) {
    throw new SyncError('invalid-settings', 'subdir 必须是非空的相对路径。');
  }
  if (subdir.startsWith('/') || subdir.endsWith('/') || subdir.includes('\\') || subdir.includes('\0')) {
    throw new SyncError('invalid-settings', 'subdir 必须是使用 / 分隔的相对路径。');
  }
  for (const seg of subdir.split('/')) {
    if (seg === '' || seg === '.' || seg === '..' || seg.toLowerCase() === '.git') {
      throw new SyncError('invalid-settings', `subdir 不允许包含 . / .. / .git 段：${subdir}`);
    }
    if (!SUBDIR_SEGMENT.test(seg)) {
      throw new SyncError('invalid-settings', `subdir 段包含非法字符：${seg}`);
    }
  }
  return subdir;
}

function isInsideOrEqual(parent, child) {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  if (rel === '') return true;
  return !rel.startsWith('..') && !path.isAbsolute(rel);
}

/**
 * Validate and normalize settings. Only known keys are kept; passphrase is never accepted.
 * `home` and `profileDir` are used to expand ~ and reject unsafe cacheDir locations.
 */
export function normalizeSettings(input, { home, profileDir } = {}) {
  if (input === undefined || input === null) input = {};
  if (typeof input !== 'object' || Array.isArray(input)) {
    throw new SyncError('invalid-settings', 'settings 必须是对象');
  }
  const out = {};
  for (const key of SETTINGS_KEYS) {
    out[key] = input[key] === undefined ? DEFAULT_SETTINGS[key] : input[key];
  }
  // gitUrl 允许为空（未配置），真正执行 Git 同步操作时再由 service 提示填写。
  if (out.gitUrl !== '') validateGitUrl(out.gitUrl);
  validateBranch(out.branch);
  validateSubdir(out.subdir);
  if (typeof out.sshKeyPath !== 'string') throw new SyncError('invalid-settings', 'sshKeyPath 必须是字符串');
  if (typeof out.cacheDir !== 'string') throw new SyncError('invalid-settings', 'cacheDir 必须是字符串');
  if (typeof out.syncSecrets !== 'boolean') throw new SyncError('invalid-settings', 'syncSecrets 必须是布尔值');

  if (out.sshKeyPath !== '') {
    out.sshKeyPath = home ? expandHome(out.sshKeyPath, home) : out.sshKeyPath;
    if (!isAbsoluteFsPath(out.sshKeyPath)) {
      throw new SyncError('invalid-settings', 'sshKeyPath 必须为空或绝对路径。');
    }
  }
  if (out.cacheDir !== '') {
    out.cacheDir = home ? expandHome(out.cacheDir, home) : out.cacheDir;
    if (!isAbsoluteFsPath(out.cacheDir)) {
      throw new SyncError('invalid-settings', 'cacheDir 必须为空或绝对路径。');
    }
    const resolvedCache = path.resolve(out.cacheDir);
    if (profileDir && isInsideOrEqual(profileDir, resolvedCache)) {
      throw new SyncError('invalid-settings', 'cacheDir 不能位于当前 DSH profile 目录内。');
    }
    if (home && path.resolve(home) === resolvedCache) {
      throw new SyncError('invalid-settings', 'cacheDir 不能直接使用 DSH home 目录本身。');
    }
  }
  return out;
}

/** Best-effort settings for loading: invalid stored values fall back to defaults individually. */
export function coerceStoredSettings(config, { home, profileDir } = {}) {
  const raw = config && typeof config === 'object' ? config : {};
  const candidate = {};
  for (const key of SETTINGS_KEYS) {
    candidate[key] = raw[key] === undefined ? DEFAULT_SETTINGS[key] : raw[key];
  }
  try {
    return normalizeSettings(candidate, { home, profileDir });
  } catch {
    const safe = { ...DEFAULT_SETTINGS };
    try {
      validateGitUrl(candidate.gitUrl);
      safe.gitUrl = candidate.gitUrl;
    } catch { /* keep default */ }
    try {
      validateBranch(candidate.branch);
      safe.branch = candidate.branch;
    } catch { /* keep default */ }
    try {
      validateSubdir(candidate.subdir);
      safe.subdir = candidate.subdir;
    } catch { /* keep default */ }
    if (typeof candidate.sshKeyPath === 'string' && (candidate.sshKeyPath === '' || isAbsoluteFsPath(expandHome(candidate.sshKeyPath, home || '')))) {
      safe.sshKeyPath = candidate.sshKeyPath;
    }
    if (typeof candidate.cacheDir === 'string' && (candidate.cacheDir === '' || isAbsoluteFsPath(expandHome(candidate.cacheDir, home || '')))) {
      safe.cacheDir = candidate.cacheDir;
    }
    if (typeof candidate.syncSecrets === 'boolean') safe.syncSecrets = candidate.syncSecrets;
    try {
      return normalizeSettings(safe, { home, profileDir });
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}

// ---------------------------------------------------------------------------
// Safe relative paths (POSIX style used inside snapshots and data dirs)
// ---------------------------------------------------------------------------

/** Validate a data-relative path: relative, / separated, no .., no drive, no backslash, no NUL. */
export function isSafeRelPath(p) {
  if (typeof p !== 'string' || p === '' || p.length > 1024) return false;
  if (p.includes('\\') || p.includes('\0')) return false;
  if (p.startsWith('/') || /^[A-Za-z]:/.test(p)) return false;
  const segments = p.split('/');
  for (const seg of segments) {
    if (seg === '' || seg === '.' || seg === '..') return false;
  }
  return true;
}

export function assertSafeRelPath(p) {
  if (!isSafeRelPath(p)) {
    throw new SyncError('unsafe-path', `不安全的相对路径：${String(p)}`);
  }
  return p;
}

/** Resolve a relative POSIX path below root, rejecting traversal and symlink components. */
export function resolveInside(root, relPath, { allowMissing = true } = {}) {
  assertSafeRelPath(relPath);
  const rootResolved = path.resolve(root);
  const target = path.resolve(rootResolved, ...relPath.split('/'));
  const rel = path.relative(rootResolved, target);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new SyncError('unsafe-path', `路径超出允许目录：${relPath}`);
  }
  // Walk existing components and refuse symlinks/reparse points.
  let current = rootResolved;
  const segments = rel.split(path.sep);
  for (let i = 0; i < segments.length; i += 1) {
    current = path.join(current, segments[i]);
    let st;
    try {
      st = fsLstat(current);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        if (allowMissing) break;
        throw new SyncError('not-found', `路径不存在：${relPath}`);
      }
      throw err;
    }
    if (st.isSymbolicLink() || isJunctionLike(current)) {
      throw new SyncError('unsafe-path', `路径包含符号链接：${relPath}`);
    }
    if (i < segments.length - 1 && !st.isDirectory()) {
      throw new SyncError('unsafe-path', `路径包含非目录组件：${relPath}`);
    }
  }
  return target;
}

// fs.lstat via a late import avoids a circular import at module load time.
function fsLstat(p) {
  return fs.lstatSync(p);
}

/**
 * Defensive Windows junction/reparse-point check for hosts where lstat() fails to report them.
 * readlink() succeeds for symlinks and junctions; directory enumeration via FindFirstFile also
 * exposes reparse points as symbolic links.
 */
export function isJunctionLike(p) {
  if (process.platform !== 'win32') return false;
  try {
    if (typeof fs.readlinkSync(p) === 'string') return true;
  } catch { /* not a link */ }
  try {
    const parent = path.dirname(p);
    const name = path.basename(p);
    const entry = fs.readdirSync(parent, { withFileTypes: true }).find((item) => item.name === name);
    return !!(entry && typeof entry.isSymbolicLink === 'function' && entry.isSymbolicLink());
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Mutex (immediate busy, no queueing)
// ---------------------------------------------------------------------------

export class Mutex {
  constructor() {
    this.locked = false;
  }

  async run(task) {
    if (this.locked) {
      throw new SyncError('busy', '已有同步操作正在进行，请稍候再试。', undefined, 409);
    }
    this.locked = true;
    try {
      return await task();
    } finally {
      this.locked = false;
    }
  }
}

export function truncate(text, max = 4000) {
  if (typeof text !== 'string') return '';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export { PLUGIN_NAME };
