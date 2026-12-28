import { stringify } from 'yaml';

const options = { lineWidth: 0, blockQuote: false, aliasDuplicateObjects: false };
const columns = ['local', 'result', 'remote'];

function masked(_key, value) {
  return value?.$dshSyncSecret === true && Object.keys(value).length === 1 ? '••••••' : value;
}

// Serialize one structural block at a time so a multiline value never shifts
// subsequent keys off their corresponding lines in the other columns.
export function yamlRows(root, { valueFor = null } = {}) {
  const rows = [];
  const numbers = { local: 0, result: 0, remote: 0 };
  function visit(node, indent) {
    const cells = {};
    for (const column of columns) {
      const value = valueFor ? valueFor(node, column) : node[column];
      if (value === undefined) continue;
      const nested = node.children && value !== null && typeof value === 'object' && Object.keys(value).length > 0;
      if (nested && node.key === undefined) continue;
      const block = node.key === undefined ? value : { [node.key]: nested ? {} : value };
      const text = stringify(block, masked, options).trimEnd();
      const lines = (nested ? text.replace(/ \{\}$/, '') : text).split('\n');
      cells[column] = lines.map(line => ({ no: ++numbers[column], text: indent + line }));
    }
    if (Object.keys(cells).length) rows.push({ node, cells });
    const nextIndent = node.key === undefined ? indent : indent + '  ';
    node.children?.forEach(c => visit(c, nextIndent));
  }
  visit(root, '');
  return rows;
}
