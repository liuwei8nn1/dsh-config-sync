// Small view helpers shared by client components (no React here).
import { DICTS, translate } from './i18n.js';

export function mergeKey(rowId, path) {
  return `${rowId}\u0000${path}`;
}

// Send both sides explicitly. Secret fields have a different backend fallback
// when a caller omits its choice, so an empty map cannot mean "all remote".
export function mergeFieldChoices(entries, choices) {
  const out = {};
  for (const { rowId, diffs } of entries) {
    const fields = {};
    for (const { path } of diffs || []) {
      fields[path] = choices[mergeKey(rowId, path)] === 'local' ? 'local' : 'remote';
    }
    if (Object.keys(fields).length) out[rowId] = fields;
  }
  return out;
}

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

/** Human description for an entry in the independent settings section (builtin/storage). */
export function settingEntryDescription(t, rowId, sourceKind) {
  if (sourceKind === 'storage') return t('entryDesc.storageOverrides');
  const key = `entryDesc.${rowId}`;
  const text = t(key);
  return text && text !== key ? text : t('entryDesc.generic');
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

/** LCS line diff for code-style config diff (returns [{ t:' '|'+'|'-', text, a?, b? }]). */
export function lineDiff(aText, bText) {
  const a = aText === '' ? [] : String(aText).replace(/\r\n/g, '\n').split('\n');
  const b = bText === '' ? [] : String(bText).replace(/\r\n/g, '\n').split('\n');
  const n = a.length;
  const m = b.length;
  const out = [];
  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix += 1;
  for (let i = 0; i < prefix; i += 1) out.push({ t: ' ', text: a[i], a: i + 1, b: i + 1 });
  const aMid = a.slice(prefix, n - suffix);
  const bMid = b.slice(prefix, m - suffix);
  const aa = aMid.length;
  const bb = bMid.length;
  if (aa === 0) {
    for (let j = 0; j < bb; j += 1) out.push({ t: '+', text: bMid[j], b: prefix + j + 1 });
  } else if (bb === 0) {
    for (let i = 0; i < aa; i += 1) out.push({ t: '-', text: aMid[i], a: prefix + i + 1 });
  } else if (aa * bb > 1_000_000) {
    for (let i = 0; i < aa; i += 1) out.push({ t: '-', text: aMid[i], a: prefix + i + 1 });
    for (let j = 0; j < bb; j += 1) out.push({ t: '+', text: bMid[j], b: prefix + j + 1 });
  } else {
    const width = bb + 1;
    const dp = new Uint32Array((aa + 1) * width);
    for (let i = aa - 1; i >= 0; i -= 1) {
      for (let j = bb - 1; j >= 0; j -= 1) {
        dp[i * width + j] = aMid[i] === bMid[j]
          ? dp[(i + 1) * width + (j + 1)] + 1
          : Math.max(dp[(i + 1) * width + j], dp[i * width + (j + 1)]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < aa && j < bb) {
      if (aMid[i] === bMid[j]) {
        out.push({ t: ' ', text: aMid[i], a: prefix + i + 1, b: prefix + j + 1 });
        i += 1; j += 1;
      } else if (dp[(i + 1) * width + j] >= dp[i * width + (j + 1)]) {
        out.push({ t: '-', text: aMid[i], a: prefix + i + 1 });
        i += 1;
      } else {
        out.push({ t: '+', text: bMid[j], b: prefix + j + 1 });
        j += 1;
      }
    }
    while (i < aa) { out.push({ t: '-', text: aMid[i], a: prefix + i + 1 }); i += 1; }
    while (j < bb) { out.push({ t: '+', text: bMid[j], b: prefix + j + 1 }); j += 1; }
  }
  for (let k = 0; k < suffix; k += 1) {
    const ai = n - suffix + k;
    const bi = m - suffix + k;
    out.push({ t: ' ', text: a[ai], a: ai + 1, b: bi + 1 });
  }
  return out;
}

/**
 * Build aligned side-by-side rows from two pretty-printed JSON strings.
 * Each row: { left: { no, text, kind } | null, right: { no, text, kind } | null }.
 * kind: 'ctx' | 'del' (local only) | 'add' (remote only).
 */
export function sideBySideRows(aText, bText) {
  const lines = lineDiff(aText, bText);
  const rows = [];
  let i = 0;
  while (i < lines.length) {
    const cur = lines[i];
    if (cur.t === ' ') {
      rows.push({ left: { no: cur.a, text: cur.text, kind: 'ctx' }, right: { no: cur.b, text: cur.text, kind: 'ctx' } });
      i += 1;
      continue;
    }
    const dels = [];
    const adds = [];
    while (i < lines.length && lines[i].t === '-') { dels.push(lines[i]); i += 1; }
    while (i < lines.length && lines[i].t === '+') { adds.push(lines[i]); i += 1; }
    if (dels.length === 0 && adds.length === 0) { i += 1; continue; }
    const len = Math.max(dels.length, adds.length);
    for (let k = 0; k < len; k += 1) {
      rows.push({
        left: dels[k] ? { no: dels[k].a, text: dels[k].text, kind: 'del' } : null,
        right: adds[k] ? { no: adds[k].b, text: adds[k].text, kind: 'add' } : null,
      });
    }
  }
  return rows;
}

export function prettyJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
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
