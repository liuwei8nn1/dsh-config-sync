// Small view helpers shared by client components (no React here).
import { DICTS, translate } from './i18n.js';

export function isMissing(v) {
  return !!(v && typeof v === 'object' && v.missing === true && Object.keys(v).length === 1);
}

export function isSecretMarker(v) {
  return !!(v && typeof v === 'object' && v.$dshSyncSecret === true);
}

export function containsSecretMarker(v, depth = 0) {
  if (depth > 12 || v === null || typeof v !== 'object') return false;
  if (isSecretMarker(v)) return true;
  if (Array.isArray(v)) return v.some((x) => containsSecretMarker(x, depth + 1));
  for (const key of Object.keys(v)) {
    if (containsSecretMarker(v[key], depth + 1)) return true;
  }
  return false;
}

export function formatValue(v, t) {
  if (isMissing(v)) return t('missing');
  if (containsSecretMarker(v)) return t('secretHidden');
  if (v === null) return 'null';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  try {
    const text = JSON.stringify(v, null, 2);
    if (typeof text === 'string') return text.length > 4000 ? `${text.slice(0, 4000)}…` : text;
  } catch { /* ignore */ }
  return String(v);
}

export function shortHead(h) {
  if (typeof h !== 'string' || h === '') return '—';
  return h.length > 7 ? h.slice(0, 7) : h;
}

export function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  try {
    return d.toLocaleString();
  } catch {
    return d.toISOString();
  }
}

/** Translated error text. Never includes raw details beyond the server message. */
export function errorText(t, err) {
  const tr = typeof t === 'function' ? t : (key) => key;
  if (!err) return tr('errorGeneric');
  const code = typeof err.code === 'string' ? err.code : '';
  if (code) {
    const key = `err.${code}`;
    const known = Object.prototype.hasOwnProperty.call(DICTS.zh, key)
      || Object.prototype.hasOwnProperty.call(DICTS.en, key);
    if (known) {
      const text = tr(key);
      if (typeof text === 'string' && text !== key && text !== '') return text;
    }
  }
  const message = typeof err.message === 'string' && err.message !== '' ? err.message : '';
  if (message) return message;
  return tr('errorGeneric');
}

export function utf8ToBase64(text) {
  const str = String(text ?? '');
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }
  // Node test environment fallback.
  return Buffer.from(str, 'utf8').toString('base64');
}

export function base64ToUtf8(b64) {
  const text = String(b64 ?? '');
  if (typeof atob === 'function' && typeof TextDecoder !== 'undefined') {
    const bin = atob(text);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(text, 'base64').toString('utf8');
}

export function toneForConfigState(state) {
  switch (state) {
    case 'equal': return 'ok';
    case 'remote-changed': return 'info';
    case 'local-changed': return 'warn';
    case 'conflict':
    case 'version-conflict': return 'danger';
    case 'unsyncable':
    case 'missing-local-plugin': return 'muted';
    default: return 'muted';
  }
}

export function toneForDataState(state) {
  switch (state) {
    case 'equal': return 'ok';
    case 'remote-changed': return 'info';
    case 'local-changed':
    case 'diverged': return 'warn';
    case 'conflict': return 'danger';
    case 'needs-passphrase': return 'warn';
    default: return 'muted';
  }
}
