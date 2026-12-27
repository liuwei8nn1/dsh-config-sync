// Static checks for package metadata, locales, syntax and the committed client bundle.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const problems = [];
const fail = (msg) => problems.push(msg);

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`invalid JSON ${path.relative(root, file)}: ${err.message}`);
    return null;
  }
}

const pkg = readJson(path.join(root, 'package.json'));
if (pkg) {
  if (pkg.name !== '@liuwei8nn1/dsh-config-sync') fail('package.json name mismatch');
  if (pkg.type !== 'module') fail('package.json must be ESM ("type": "module")');
  if (!pkg.engines || pkg.engines.dsh !== '^0.4.0-rc.1') fail('package.json engines.dsh mismatch');
  if (!pkg.scripts || !pkg.scripts.build || !pkg.scripts.check || !pkg.scripts.test) fail('package.json scripts incomplete');
  const exportsMap = pkg.exports || {};
  for (const [key, val] of Object.entries(exportsMap)) {
    if (val === null || val.includes('*')) continue;
    if (!existsSync(path.join(root, val))) fail(`exports.${key} target missing: ${val}`);
  }
  for (const file of pkg.files || []) {
    if (file.includes('*')) continue;
    const target = file.endsWith('/') ? file.slice(0, -1) : file;
    if (!existsSync(path.join(root, target))) fail(`files entry missing: ${file}`);
  }
  for (const meta of [pkg.dsh?.bundle?.patch]) {
    if (meta && !existsSync(path.join(root, meta))) fail(`dsh.bundle.patch missing: ${meta}`);
  }
}

// locale files
for (const lang of ['zh', 'en']) {
  const file = path.join(root, 'locale', `${lang}.json`);
  const data = readJson(file);
  if (!data) continue;
  if (!data.meta || typeof data.meta.title !== 'string' || data.meta.title === '') fail(`locale/${lang}.json missing meta.title`);
  if (!data.meta || typeof data.meta.description !== 'string' || data.meta.description === '') fail(`locale/${lang}.json missing meta.description`);
}

// cordis patch
const patchFile = path.join(root, 'cordis.patch.yml');
if (!existsSync(patchFile)) fail('cordis.patch.yml missing');
else {
  const patch = readFileSync(patchFile, 'utf8');
  if (!patch.includes('id: dsh-config-sync')) fail('cordis.patch.yml missing id: dsh-config-sync');
  if (!patch.includes("@liuwei8nn1/dsh-config-sync")) fail('cordis.patch.yml missing package name');
}

// JS syntax checks
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git') continue;
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const jsFiles = [];
for (const rel of ['index.js', 'lib', 'scripts', 'test']) {
  const target = path.join(root, rel);
  if (!existsSync(target)) continue;
  if (statSync(target).isDirectory()) jsFiles.push(...walk(target).filter((f) => /\.(m?js)$/.test(f)));
  else if (/\.(m?js)$/.test(target)) jsFiles.push(target);
}
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    fail(`syntax check failed: ${path.relative(root, file)}: ${String(err.stderr || err.message).split('\n')[0]}`);
  }
}

// i18n key parity
const i18nFile = path.join(root, 'src/client/i18n.js');
if (!existsSync(i18nFile)) fail('src/client/i18n.js missing');
else {
  try {
    const mod = await import(pathToFileURL(i18nFile));
    const zhKeys = Object.keys(mod.DICTS.zh).sort();
    const enKeys = Object.keys(mod.DICTS.en).sort();
    const onlyZh = zhKeys.filter((k) => !(k in mod.DICTS.en));
    const onlyEn = enKeys.filter((k) => !(k in mod.DICTS.zh));
    if (onlyZh.length) fail(`i18n zh-only keys: ${onlyZh.join(', ')}`);
    if (onlyEn.length) fail(`i18n en-only keys: ${onlyEn.join(', ')}`);
  } catch (err) {
    fail(`failed to import i18n.js: ${err.message}`);
  }
}

// client bundle wrapper
const clientFile = path.join(root, 'client.js');
if (!existsSync(clientFile)) fail('client.js missing (run `npm run build`)');
else {
  const text = readFileSync(clientFile, 'utf8');
  if (!text.startsWith('window.__ModuleLoader__.load({')) fail('client.js wrapper start mismatch');
  if (!text.includes(`id: ${JSON.stringify(pkg?.name || '@liuwei8nn1/dsh-config-sync')}`)) fail('client.js id mismatch');
  if (!text.includes('factory(require)')) fail('client.js factory missing');
  if (!text.trimEnd().endsWith('});')) fail('client.js wrapper end mismatch');
  try {
    // Validate the generated JS syntax without executing it.
    new Function('window', text);
  } catch (err) {
    fail(`client.js syntax invalid: ${err.message}`);
  }
}

// client bundle should match src (report only; hard failure comes from build:check)
function pathToFileURL(p) {
  return new URL(`file://${p.replace(/\\/g, '/').replace(/^\/?/, '/')}`);
}

if (problems.length > 0) {
  console.error('check failed:');
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}
console.log('check: all static checks passed');