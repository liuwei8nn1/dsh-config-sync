// Build the browser bundle (client.js) from src/client/index.jsx for DSH's __ModuleLoader__.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outFile = path.join(root, 'client.js');
const checkOnly = process.argv.includes('--check');

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const pluginId = pkg.name;

const result = await build({
  entryPoints: [path.join(root, 'src/client/index.jsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  charset: 'utf8',
  jsx: 'automatic',
  legalComments: 'none',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/dsh-client-ui-primitives/client'],
  logLevel: 'warning',
});

if (!result.outputFiles || result.outputFiles.length === 0) {
  console.error('build-client: esbuild produced no output');
  process.exit(1);
}

const code = result.outputFiles[0].text;
const wrapped = [
  'window.__ModuleLoader__.load({',
  `  id: ${JSON.stringify(pluginId)},`,
  '  factory(require) {',
  '    var module = { exports: {} };',
  '    var exports = module.exports;',
  code.trimEnd(),
  '    return module.exports;',
  '  },',
  '});',
  '',
].join('\n');

if (checkOnly) {
  let existing = null;
  try {
    existing = await readFile(outFile, 'utf8');
  } catch {
    console.error('build-client --check: client.js is missing; run `npm run build` first.');
    process.exit(1);
  }
  if (existing !== wrapped) {
    console.error('build-client --check: client.js is out of date with src/client; run `npm run build`.');
    process.exit(1);
  }
  console.log('build-client --check: client.js is up to date');
} else {
  await writeFile(outFile, wrapped, 'utf8');
  console.log(`build-client: wrote client.js (${Buffer.byteLength(wrapped)} bytes)`);
}