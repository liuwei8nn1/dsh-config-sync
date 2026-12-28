// Shared constants for dsh-config-sync (host side).

export const PLUGIN_NAME = '@liuwei8nn1/dsh-config-sync';
export const SELF_PACKAGE = PLUGIN_NAME;
/** Package basename; also the plugin's own data directory under ~/.dsh. */
export const SELF_DATA_DIR = 'dsh-config-sync';
export const PLUGIN_VERSION = '0.1.0';

export const API_PREFIX = '/dsh-config-sync/api';
export const LOCALE_NS = 'dshConfigSync';
export const PANEL_ID = 'dsh-config-sync';

export const SCHEMA_VERSION = 1;
export const MAX_BODY_BYTES = 16 * 1024 * 1024;
/** Upper bound for one DSH plugin-manager operation (install/upgrade/remove/enable) before the UI lock is released. */
export const PLUGIN_ACTION_TIMEOUT_MS = 5 * 60 * 1000;

export const DEFAULT_SETTINGS = Object.freeze({
  gitUrl: '',
  branch: 'main',
  subdir: 'dsh-sync',
  sshKeyPath: '',
  cacheDir: '',
  syncSecrets: false,
});

export const SETTINGS_KEYS = Object.freeze(Object.keys(DEFAULT_SETTINGS));

export const DATA_LIMITS = Object.freeze({
  maxFileBytes: 2 * 1024 * 1024,
  maxTotalBytes: 20 * 1024 * 1024,
  maxFiles: 1000,
  maxTextBytes: 512 * 1024,
  maxDiffTextBytes: 256 * 1024,
  maxBackupTotalBytes: 50 * 1024 * 1024,
});

export const ENVELOPE_PARAMS = Object.freeze({
  v: 1,
  alg: 'aes-256-gcm',
  kdf: 'scrypt',
  N: 16384,
  r: 8,
  p: 1,
});

export const SECRET_MARKER = Object.freeze({ $dshSyncSecret: true });

/** Top-level names under the DSH home that are never plugin data directories. */
export const RESERVED_HOME_DIRS = Object.freeze([
  'profiles',
  'dsh-config-sync',
  'node_modules',
  'attachments',
  'cache',
  'logs',
  'sessions',
  'state',
  'storages',
  'tools',
]);

export const EXCLUDED_DATA_DIRS = Object.freeze(['.git', 'node_modules', 'work', 'tmp', 'cache', 'logs']);
export const EXCLUDED_DATA_FILES = Object.freeze(['.DS_Store', 'Thumbs.db']);
export const EXCLUDED_DATA_EXTS = Object.freeze(['.log', '.lock', '.tmp', '.swp']);

export const OFFICIAL_SCOPES = Object.freeze(['@deepseek-ai/', '@deepseek/', '@deepseek-harness/']);

export const DATA_SECRETS_FILE = 'secrets.enc.json';
export const PLUGINS_FILE = 'plugins.json';
