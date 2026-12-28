// Secret detection, config sanitization and AES-256-GCM + scrypt envelopes.
import crypto from 'node:crypto';
import path from 'node:path';
import { ENVELOPE_PARAMS } from './constants.js';
import {
  SyncError, isPlainObject, deepClone, canonicalJson, sha256Hex,
} from './util.js';

// ---------------------------------------------------------------------------
// Key / value / filename detection
// ---------------------------------------------------------------------------

const SENSITIVE_KEY_SUBSTRINGS = [
  'secret', 'password', 'passwd', 'passphrase', 'credential', 'privatekey',
  'apikey', 'accesstoken', 'refreshtoken', 'authtoken', 'idtoken', 'bearertoken',
  'sessiontoken', 'authorization', 'cookie', 'clientsecret',
];

const SENSITIVE_KEY_EXACT = new Set([
  'token', 'pwd', 'auth', 'apitoken', 'accesskey', 'secretkey', 'key',
]);

/** Normalized key check. maxTokens / tokenLimit / tokenBudget / tokenizer / tokenCount are intentionally NOT secret. */
export function isSensitiveKey(key) {
  if (typeof key !== 'string') return false;
  const norm = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (norm === '') return false;
  if (SENSITIVE_KEY_EXACT.has(norm)) return true;
  return SENSITIVE_KEY_SUBSTRINGS.some((part) => norm.includes(part));
}

const STRONG_VALUE_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /sk-[A-Za-z0-9_-]{16,}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /AKIA[0-9A-Z]{16}/,
  /Bearer\s+[A-Za-z0-9._~+/-]{16,}/,
  /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/,
];

export function isStrongSecretString(value) {
  if (typeof value !== 'string' || value.length < 8) return false;
  return STRONG_VALUE_PATTERNS.some((re) => re.test(value));
}

const ENV_ASSIGNMENT = /(?:^|\n)\s*(?:export\s+)?[A-Za-z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|PASSWD|PASSPHRASE|CREDENTIAL|AUTH)[A-Za-z0-9_]*\s*=/i;

const SENSITIVE_FILENAME_PATTERNS = [
  /^\.env$/i,
  /^\.env\./i,
  /^\.credentials/i,
  /^\.askpass/i,
  /^auth\.json$/i,
  /^credentials/i,
  /^cookies/i,
  /^secrets/i,
  /^token/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /^id_rsa/i,
  /^id_ed25519/i,
  /\.keystore$/i,
];

export function isSensitiveFilename(filePath) {
  const base = path.basename(String(filePath).replace(/\\/g, '/'));
  return SENSITIVE_FILENAME_PATTERNS.some((re) => re.test(base));
}

export function looksLikeEnvSecret(text) {
  return typeof text === 'string' && ENV_ASSIGNMENT.test(text);
}

// ---------------------------------------------------------------------------
// Config sanitization
// ---------------------------------------------------------------------------

/**
 * Replace secret values with the public marker and record JSON pointers of secrets.
 * Returns { effective, secretPaths, rawSecrets } where rawSecrets maps pointer -> original value.
 */
export function sanitizeConfig(effective, { forceSensitiveKeys = [] } = {}) {
  const forceSet = new Set((Array.isArray(forceSensitiveKeys) ? forceSensitiveKeys : []).map((k) => String(k).toLowerCase()));
  const secretPaths = [];
  const rawSecrets = {};
  const markSecret = (path, value, outValue) => {
    secretPaths.push(path);
    rawSecrets[path] = deepClone(value);
    return outValue;
  };
  const walk = (value, pointer, forced = false) => {
    // A public snapshot may already contain markers under env, headers or arrays.
    if (isSecretMarker(value)) return deepClone(value);
    if (Array.isArray(value)) {
      return value.map((item, index) => walk(item, `${pointer}/${index}`, forced));
    }
    if (isPlainObject(value)) {
      const out = {};
      for (const key of Object.keys(value).sort()) {
        const childPointer = `${pointer}/${escapePointerToken(key)}`;
        const child = value[key];
        if (forced) {
          if (Array.isArray(child)) {
            out[key] = walk(child, childPointer, true);
          } else if (isPlainObject(child)) {
            // Preserve structure while protecting every leaf value below a forced-sensitive subtree.
            out[key] = walk(child, childPointer, true);
          } else {
            out[key] = markSecret(childPointer, child, { $dshSyncSecret: true });
          }
          continue;
        }
        if (isSensitiveKey(key)) {
          if (isSecretMarker(child)) {
            out[key] = deepClone(child);
          } else {
            out[key] = markSecret(childPointer, child, { $dshSyncSecret: true });
          }
          continue;
        }
        if (typeof child === 'string' && isStrongSecretString(child)) {
          out[key] = markSecret(childPointer, child, { $dshSyncSecret: true });
          continue;
        }
        out[key] = walk(child, childPointer, forceSet.has(key.toLowerCase()));
      }
      return out;
    }
    if (forced) {
      return markSecret(pointer, value, { $dshSyncSecret: true });
    }
    if (typeof value === 'string' && isStrongSecretString(value)) {
      return markSecret(pointer, value, { $dshSyncSecret: true });
    }
    return value;
  };
  const effectiveOut = walk(effective ?? {}, '', false);
  secretPaths.sort();
  return { effective: effectiveOut, secretPaths, rawSecrets };
}

export function isSecretMarker(value) {
  return isPlainObject(value) && Object.keys(value).length === 1 && value.$dshSyncSecret === true;
}

/** Collect JSON pointers of secret markers in an already-sanitized value. */
export function collectSecretMarkers(value) {
  const paths = [];
  const walk = (v, pointer) => {
    if (isSecretMarker(v)) {
      paths.push(pointer);
      return;
    }
    if (Array.isArray(v)) {
      v.forEach((item, i) => walk(item, `${pointer}/${i}`));
      return;
    }
    if (isPlainObject(v)) {
      for (const key of Object.keys(v)) walk(v[key], `${pointer}/${escapePointerToken(key)}`);
    }
  };
  walk(value, '');
  paths.sort();
  return paths;
}

export function escapePointerToken(token) {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
}

// ---------------------------------------------------------------------------
// Data file secret detection
// ---------------------------------------------------------------------------

function jsonHasSecret(value) {
  if (Array.isArray(value)) return value.some(jsonHasSecret);
  if (isPlainObject(value)) {
    for (const key of Object.keys(value)) {
      const child = value[key];
      if (isSensitiveKey(key)) return true;
      if (typeof child === 'string' && isStrongSecretString(child)) return true;
      if (jsonHasSecret(child)) return true;
    }
    return false;
  }
  if (typeof value === 'string' && isStrongSecretString(value)) return true;
  return false;
}

/**
 * Decide whether a data file is secret.
 * @param {string} relPath relative path inside the plugin data dir
 * @param {Buffer} buffer file bytes
 * @returns {boolean}
 */
export function isSecretDataFile(relPath, buffer) {
  if (isSensitiveFilename(relPath)) return true;
  if (!buffer || buffer.length === 0) return false;
  // NUL byte suggests binary; still scan for strong token patterns in UTF-8/latin1 preview.
  const text = buffer.toString('utf8');
  const isJson = relPath.toLowerCase().endsWith('.json');
  if (isJson) {
    try {
      const parsed = JSON.parse(text);
      if (jsonHasSecret(parsed)) return true;
    } catch {
      // fall through to text scanning
    }
  }
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) return true;
  for (const re of STRONG_VALUE_PATTERNS) {
    if (re.test(text)) return true;
  }
  if (looksLikeEnvSecret(text)) return true;
  return false;
}

// ---------------------------------------------------------------------------
// Encryption envelopes
// ---------------------------------------------------------------------------

export function configAad(plugin) {
  return `dsh-config-sync/v1/config/${plugin}`;
}

export function dataAad(plugin) {
  return `dsh-config-sync/v1/data/${plugin}`;
}

export function settingsAad(sourceId) {
  return `dsh-config-sync/v1/settings/${sourceId}`;
}

function requirePassphrase(passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length === 0) {
    throw new SyncError('passphrase-required', '需要输入口令才能加解密密钥。');
  }
}

/**
 * Encrypt a JSON-serializable plaintext object into the v1 envelope.
 * Fresh random salt + iv per call. AAD binds the envelope to its purpose and plugin.
 */
export function encryptEnvelope(plaintext, passphrase, aad) {
  requirePassphrase(passphrase);
  if (typeof aad !== 'string' || aad === '') throw new Error('AAD is required');
  const { N, r, p } = ENVELOPE_PARAMS;
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32, { N, r, p, maxmem: 128 * 1024 * 1024 });
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(aad, 'utf8'));
  const plaintextBuf = Buffer.from(JSON.stringify(plaintext), 'utf8');
  const data = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    v: ENVELOPE_PARAMS.v,
    alg: ENVELOPE_PARAMS.alg,
    kdf: ENVELOPE_PARAMS.kdf,
    N,
    r,
    p,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: data.toString('base64'),
  };
}

/**
 * Decrypt a v1 envelope and parse its JSON plaintext.
 * Any authentication failure (wrong passphrase, tampered data, wrong AAD, malformed envelope) → bad-passphrase.
 */
export function decryptEnvelope(envelope, passphrase, aad) {
  requirePassphrase(passphrase);
  try {
    if (!isPlainObject(envelope)) throw new Error('envelope missing');
    const { v, alg, kdf, N, r, p, salt, iv, tag, data } = envelope;
    if (v !== 1 || alg !== 'aes-256-gcm' || kdf !== 'scrypt') throw new Error('unsupported envelope');
    if (N !== 16384 || r !== 8 || p !== 1) throw new Error('unsupported kdf parameters');
    const saltBuf = Buffer.from(String(salt ?? ''), 'base64');
    const ivBuf = Buffer.from(String(iv ?? ''), 'base64');
    const tagBuf = Buffer.from(String(tag ?? ''), 'base64');
    const dataBuf = Buffer.from(String(data ?? ''), 'base64');
    if (saltBuf.length !== 16 || ivBuf.length !== 12 || tagBuf.length !== 16) throw new Error('bad envelope sizes');
    const key = crypto.scryptSync(passphrase, saltBuf, 32, { N, r, p, maxmem: 128 * 1024 * 1024 });
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, ivBuf);
    decipher.setAAD(Buffer.from(aad, 'utf8'));
    decipher.setAuthTag(tagBuf);
    const plain = Buffer.concat([decipher.update(dataBuf), decipher.final()]);
    return JSON.parse(plain.toString('utf8'));
  } catch (err) {
    if (err instanceof SyncError) throw err;
    throw new SyncError('bad-passphrase', '口令错误或加密数据已损坏，无法解密。');
  }
}

/** Stable fingerprint of an encrypted envelope (ciphertext comparison when decryption is unavailable). */
export function envelopeFingerprint(envelope) {
  if (!isPlainObject(envelope)) return null;
  return sha256Hex(canonicalJson(envelope));
}

/** Validate the public shape of an envelope without decrypting. */
export function isEnvelopeLike(value) {
  return isPlainObject(value)
    && value.v === 1
    && value.alg === 'aes-256-gcm'
    && value.kdf === 'scrypt'
    && typeof value.salt === 'string'
    && typeof value.iv === 'string'
    && typeof value.tag === 'string'
    && typeof value.data === 'string';
}
