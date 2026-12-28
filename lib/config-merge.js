// Shared by the browser preview and the writer. Only undefined represents absence.
const marker = v => v?.$dshSyncSecret === true && Object.keys(v).length === 1;
const mapping = v => v !== null && typeof v === 'object' && !Array.isArray(v) && !marker(v);
const child = (v, key) => v && Object.hasOwn(v, key) ? v[key] : undefined;

// In a delete-vs-edit comparison the public marker alone cannot establish
// that the surviving secret is unchanged from the baseline.
function dropsSecret(base, next) {
  if (marker(base)) return !marker(next);
  return base && typeof base === 'object' && Object.keys(base).some(k => dropsSecret(base[k], child(next, k)));
}

function equal(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && equal(a[k], b[k]));
}

/** Intermediate nodes retain all three columns for aligned, path-based rendering. */
export function mergeConfigEntry(entry, choices = {}) {
  const conflicts = [];
  const secretChanges = new Set();
  for (const diff of entry.diffs) {
    if (!diff.secret) continue;
    // A choice on an atomic parent (e.g. an array) also decides its hidden values.
    let path = diff.path;
    while (true) {
      secretChanges.add(path);
      if (!path) break;
      path = path.slice(0, path.lastIndexOf('/'));
    }
  }

  function visit(local, remote, base, path, key) {
    const node = { key, path, local, remote };
    if (mapping(local) && mapping(remote) && (base === undefined || mapping(base))) {
      const keys = [...new Set([...Object.keys(local), ...Object.keys(remote)])].sort();
      node.children = keys.map(k => visit(child(local, k), child(remote, k), child(base, k),
        path + '/' + k.replace(/~/g, '~0').replace(/\//g, '~1'), k));
      node.result = Object.fromEntries(node.children.filter(c => c.result !== undefined).map(c => [c.key, c.result]));
      return node;
    }

    node.remoteBlocked = entry.blockedArrays?.some(p => p === path || p.startsWith(path + '/')) ?? false;
    node.secret = secretChanges.has(path);
    if (!node.secret && equal(local, remote)) {
      node.result = local;
      return node;
    }

    // A masked baseline cannot prove which plaintext changed.
    if (entry.baselineKnown && !node.secret && !(path === '' && entry.confirmDeletion)) {
      if (!node.remoteBlocked && equal(base, local) && !dropsSecret(base, remote)) node.side = 'remote';
      else if (equal(base, remote) && !dropsSecret(base, local)) node.side = 'local';
    }
    if (!node.side) {
      node.conflict = true;
      const choice = child(choices, path);
      if (choice === 'local' || (choice === 'remote' && !node.remoteBlocked)) node.side = choice;
      conflicts.push(node);
    }
    node.result = node.side ? node[node.side] : undefined;
    return node;
  }

  const root = visit(entry.localPresent ? entry.localEffective : undefined,
    entry.remotePresent ? entry.remoteEffective : undefined,
    entry.baselineKnown && entry.basePresent ? entry.baseEffective : undefined, '', undefined);
  return { root, conflicts };
}
