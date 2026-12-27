// JSON pointer helpers, three-way JSON diff and LCS line diff.
import { canonicalJson, isPlainObject, deepClone } from './util.js';

export function parsePointer(pointer) {
  if (pointer === '' || pointer === undefined || pointer === null) return [];
  if (typeof pointer !== 'string' || !pointer.startsWith('/')) {
    throw new Error(`Invalid JSON pointer: ${String(pointer)}`);
  }
  return pointer.slice(1).split('/').map((token) => token.replace(/~1/g, '/').replace(/~0/g, '~'));
}

export function escapeToken(token) {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
}

export function joinPointer(base, token) {
  return `${base}/${escapeToken(token)}`;
}

/** Returns { found, value }. */
export function getAtPointer(root, pointer) {
  let current = root;
  for (const token of parsePointer(pointer)) {
    if (Array.isArray(current)) {
      const index = Number(token);
      if (!Number.isInteger(index) || index < 0 || index >= current.length) return { found: false, value: undefined };
      current = current[index];
    } else if (isPlainObject(current)) {
      if (!Object.prototype.hasOwnProperty.call(current, token)) return { found: false, value: undefined };
      current = current[token];
    } else {
      return { found: false, value: undefined };
    }
  }
  return { found: true, value: current };
}

/** Set a value at pointer, creating intermediate plain objects/arrays as needed. Mutates root; returns root. */
export function setAtPointer(root, pointer, value) {
  const tokens = parsePointer(pointer);
  if (tokens.length === 0) return value;
  if (root === null || typeof root !== 'object') root = {};
  let current = root;
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const token = tokens[i];
    const nextIsIndex = /^\d+$/.test(tokens[i + 1]);
    if (Array.isArray(current)) {
      const index = Number(token);
      if (!Number.isInteger(index) || index < 0) throw new Error(`Invalid array index: ${token}`);
      while (current.length <= index) current.push(null);
      if (current[index] === null || typeof current[index] !== 'object') {
        current[index] = nextIsIndex ? [] : {};
      }
      current = current[index];
    } else {
      if (current[token] === null || typeof current[token] !== 'object') {
        current[token] = nextIsIndex ? [] : {};
      }
      current = current[token];
    }
  }
  const last = tokens[tokens.length - 1];
  if (Array.isArray(current)) {
    const index = Number(last);
    if (!Number.isInteger(index) || index < 0) throw new Error(`Invalid array index: ${last}`);
    while (current.length <= index) current.push(null);
    current[index] = deepClone(value);
  } else {
    current[last] = deepClone(value);
  }
  return root;
}

/** Delete the value at pointer. Returns true when something was deleted. */
export function deleteAtPointer(root, pointer) {
  const tokens = parsePointer(pointer);
  if (tokens.length === 0) return false;
  let current = root;
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const token = tokens[i];
    if (Array.isArray(current)) {
      const index = Number(token);
      if (!Number.isInteger(index) || index < 0 || index >= current.length) return false;
      current = current[index];
    } else if (isPlainObject(current)) {
      if (!Object.prototype.hasOwnProperty.call(current, token)) return false;
      current = current[token];
    } else {
      return false;
    }
  }
  const last = tokens[tokens.length - 1];
  if (Array.isArray(current)) {
    const index = Number(last);
    if (!Number.isInteger(index) || index < 0 || index >= current.length) return false;
    current.splice(index, 1);
    return true;
  }
  if (isPlainObject(current) && Object.prototype.hasOwnProperty.call(current, last)) {
    delete current[last];
    return true;
  }
  return false;
}

export const MISSING = Object.freeze({ missing: true });

export function wireValue(found, value) {
  return found ? deepClone(value) : { missing: true };
}

/**
 * Field-level diff between local and remote JSON values.
 * Missing values are represented on the wire as { missing: true }.
 * kind is relative to local: 'added' (remote only), 'removed' (local only), 'changed'.
 * `base` is included when a baseline value exists at that path.
 */
export function diffJson(local, remote, base) {
  const diffs = [];
  const hasBase = base !== undefined;

  const walk = (l, r, b, pointer) => {
    const lFound = l !== MISSING;
    const rFound = r !== MISSING;
    if (!lFound && !rFound) return;
    if (!lFound) {
      if (hasBase && b !== MISSING) {
        diffs.push({ path: pointer, kind: 'added', local: { missing: true }, remote: deepClone(r), base: deepClone(b) });
      } else {
        diffs.push({ path: pointer, kind: 'added', local: { missing: true }, remote: deepClone(r) });
      }
      return;
    }
    if (!rFound) {
      if (hasBase && b !== MISSING) {
        diffs.push({ path: pointer, kind: 'removed', local: deepClone(l), remote: { missing: true }, base: deepClone(b) });
      } else {
        diffs.push({ path: pointer, kind: 'removed', local: deepClone(l), remote: { missing: true } });
      }
      return;
    }
    if (isPlainObject(l) && isPlainObject(r)) {
      const bObj = hasBase && b !== MISSING && isPlainObject(b) ? b : undefined;
      const keys = Array.from(new Set([...Object.keys(l), ...Object.keys(r)])).sort();
      for (const key of keys) {
        const lp = Object.prototype.hasOwnProperty.call(l, key) ? l[key] : MISSING;
        const rp = Object.prototype.hasOwnProperty.call(r, key) ? r[key] : MISSING;
        let bp = MISSING;
        if (bObj) {
          if (Object.prototype.hasOwnProperty.call(bObj, key)) bp = bObj[key];
        } else if (hasBase && b !== MISSING) {
          bp = MISSING;
        }
        walk(lp, rp, bp, joinPointer(pointer, key));
      }
      return;
    }
    if (canonicalJson(l) === canonicalJson(r)) return;
    const item = { path: pointer, kind: 'changed', local: deepClone(l), remote: deepClone(r) };
    if (hasBase && b !== MISSING) item.base = deepClone(b);
    diffs.push(item);
  };

  const l = local === undefined ? MISSING : local;
  const r = remote === undefined ? MISSING : remote;
  const b = base === undefined ? MISSING : base;
  walk(l, r, b, '');
  return diffs;
}

/** Split text into lines; keeps a trailing empty line for a trailing newline. */
export function splitLines(text) {
  if (text === '') return [];
  const normalized = String(text).replace(/\r\n/g, '\n');
  return normalized.split('\n');
}

/**
 * LCS line diff. Returns array of { t: ' '|'+'|'-', text, a?, b? } with 1-based line numbers.
 */
export function lineDiff(aText, bText) {
  const a = splitLines(aText ?? '');
  const b = splitLines(bText ?? '');
  const n = a.length;
  const m = b.length;
  const out = [];

  // Common prefix / suffix trimming keeps the DP small for typical files.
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
  } else if (aa * bb > 4_000_000) {
    // Too large for a full LCS table: emit a plain replace block.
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
        i += 1;
        j += 1;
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
