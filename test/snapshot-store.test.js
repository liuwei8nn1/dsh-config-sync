import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isOfficialPluginName, isLocalSpec, detectSourceKind, listLocalPlugins,
  captureLocalConfigs, capturePluginDataDir, captureLocalData, captureLocalSnapshot,
  resolvePluginDataDir, targetPluginDataDir, removePluginDataDir, publicPluginList,
} from '../lib/snapshot.js';
import {
  buildConfigFile, buildDataTree, writeProfileTree, readProfileTree, readRemoteDataBlob,
  ensureDevice, readBaseline, writeBaseline, getProfileBaseline, ensureProfileBaseline,
  ensureBasePlugin, readLast, writeLast, configRelPath, dataDirRelPath,
} from '../lib/store.js';
import { sha256Bytes } from '../lib/util.js';
import { mkTemp, rmDir, makePluginManager, makeConfigEditor, addConfigRow, bundle } from './helpers.js';

test('plugin name filtering and source kind detection', () => {
  assert.equal(isOfficialPluginName('@deepseek-ai/x'), true);
  assert.equal(isOfficialPluginName('@deepseek/x'), true);
  assert.equal(isOfficialPluginName('@deepseek-harness/x'), true);
  assert.equal(isOfficialPluginName('dsh-market-next'), false);
  for (const s of ['link:../x', 'file:/tmp/x', 'workspace:*', 'portal:y', 'patch:z', '/abs/path', 'C:\\x', './rel', '../rel']) {
    assert.equal(isLocalSpec(s), true, s);
  }
  for (const s of ['p@1.0.0', 'github:org/repo', 'npm:p@1', '', null]) assert.equal(isLocalSpec(s), false, String(s));
  assert.equal(detectSourceKind('link:../x'), 'local');
  assert.equal(detectSourceKind('x', 'file:/tmp/x'), 'local');
  assert.equal(detectSourceKind('github:org/repo'), 'git');
  assert.equal(detectSourceKind('git+ssh://git@x/y.git'), 'git');
  assert.equal(detectSourceKind('git@github.com:org/repo.git'), 'git');
  assert.equal(detectSourceKind('x@1.0.0'), 'registry');
});

test('listLocalPlugins filters official/not-installed/non-profile/self and detects local path plugins', async () => {
  const base = mkTemp('snap-list-');
  try {
    const profileDir = path.join(base, 'profile');
    fs.mkdirSync(profileDir, { recursive: true });
    fs.writeFileSync(path.join(profileDir, 'package.json'), JSON.stringify({
      dependencies: {
        'reg-plugin': '^1.0.0',
        'git-plugin': 'github:org/repo#main',
        'local-plugin': 'link:../local-plugin',
        'path-plugin': 'file:../path-plugin',
      },
    }));
    const bundles = [
      bundle('reg-plugin', '1.0.0', { rows: [{ rowId: 'r1' }], update: 'registry' }),
      bundle('git-plugin', '2.0.0', { source: 'github:org/repo#main', update: 'git' }),
      bundle('local-plugin', '0.1.0', { source: 'link:../local-plugin' }),
      bundle('path-plugin', '0.2.0', { source: 'file:../path-plugin', removable: false }),
      bundle('@deepseek-ai/official', '1.0.0'),
      bundle('official-flag', '1.0.0', { official: true }),
      bundle('not-installed', '1.0.0', { installed: false }),
      bundle('built-in', '1.0.0', { availability: 'builtin' }),
      bundle('dsh-config-sync', '0.1.0'),
    ];
    const pm = makePluginManager(bundles);
    const out = await listLocalPlugins({ pluginManager: pm, profileDir });
    assert.deepEqual(out.plugins.map((p) => p.name), ['reg-plugin', 'git-plugin']);
    assert.equal(out.plugins[0].sourceKind, 'registry');
    assert.equal(out.plugins[1].sourceKind, 'git');
    assert.equal(out.plugins[1].spec, 'github:org/repo#main');
    assert.deepEqual(out.localOnlyPlugins.map((p) => p.name), ['local-plugin', 'path-plugin']);
    assert.equal(out.localOnlyPlugins[0].removable, true);
    assert.equal(out.localOnlyPlugins[1].removable, false);
    assert.equal(out.bundlesByName['reg-plugin'].update, 'registry');
    assert.deepEqual(out.bundlesByName['reg-plugin'].rows, [{ rowId: 'r1' }]);
  } finally {
    rmDir(base);
  }
});

test('captureLocalConfigs uses overrides, sanitizes secrets, marks unsyncable and groups by plugin rows', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'p', override: { a: 1, apiKey: 'secret-key', arr: [1, 2] } });
  addConfigRow(rows, { id: 'r2', moduleName: 'p', override: {}, inherited: { b: 2 } });
  addConfigRow(rows, { id: 'r3', moduleName: 'p', override: { fn: () => 1 } });
  addConfigRow(rows, { id: 'r4', moduleName: 'other', override: { x: 1 } });
  addConfigRow(rows, { id: 'r5', moduleName: 'anything', override: { y: 2 } });
  const editor = makeConfigEditor(rows);
  const out = await captureLocalConfigs({
    configEditor: editor,
    plugins: [{ name: 'p' }, { name: 'q' }],
    bundlesByName: { q: { overrides: ['r5'] } },
  });
  assert.deepEqual(Object.keys(out).sort(), ['p', 'q']);
  const p = out.p.entries;
  // r2 only has an inherited default (no profile override), so it must not be captured as local config.
  assert.deepEqual(Object.keys(p), ['r1', 'r3']);
  assert.equal(p.r1.effective.apiKey.$dshSyncSecret, true);
  assert.deepEqual(p.r1.secretPaths, ['/apiKey']);
  assert.deepEqual(p.r1.rawEffective.apiKey, 'secret-key');
  assert.equal(typeof p.r3.unsyncableReason, 'string');
  assert.equal(p.r3.effective, null);
  assert.deepEqual(Object.keys(out.q.entries), ['r5']);
});

test('capturePluginDataDir captures text/binary, flags secrets, and respects exclusions/limits', async () => {
  const base = mkTemp('snap-data-');
  try {
    const dir = path.join(base, 'plug');
    fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'hello.txt'), 'hi\n');
    fs.writeFileSync(path.join(dir, 'bin.dat'), Buffer.from([0, 1, 2, 3]));
    fs.writeFileSync(path.join(dir, '.env'), 'API_KEY=abc\n');
    fs.writeFileSync(path.join(dir, 'secret.json'), JSON.stringify({ nested: { password: 'x' } }));
    fs.writeFileSync(path.join(dir, 'debug.log'), 'ignored');
    fs.writeFileSync(path.join(dir, '.DS_Store'), 'ignored');
    fs.mkdirSync(path.join(dir, 'node_modules'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'node_modules', 'x.js'), 'ignored');
    fs.mkdirSync(path.join(dir, 'sub', '.git'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'sub', '.git', 'HEAD'), 'ignored');
    fs.mkdirSync(path.join(dir, 'repo', '.git'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'repo', 'keep.txt'), 'not synced');
    let symlinkCreated = false;
    try {
      fs.symlinkSync(path.join(dir, 'hello.txt'), path.join(dir, 'link.txt'));
      symlinkCreated = true;
    } catch { /* privilege-dependent on Windows */ }
    const out = await capturePluginDataDir(dir, { syncSecrets: false });
    assert.deepEqual(Object.keys(out.files), ['bin.dat', 'hello.txt']);
    assert.equal(out.files['hello.txt'].kind, 'text');
    assert.equal(out.files['bin.dat'].kind, 'binary');
    assert.equal(out.files['hello.txt'].sha256, sha256Bytes(Buffer.from('hi\n')));
    assert.deepEqual(Object.keys(out.secretFiles), ['.env', 'secret.json']);
    const skippedReasons = Object.fromEntries(out.skipped.map((s) => [s.path, s.reason]));
    assert.equal(skippedReasons['.env'], 'secret-omitted');
    assert.equal(skippedReasons['secret.json'], 'secret-omitted');
    if (symlinkCreated) assert.equal(skippedReasons['link.txt'], 'symlink');
    assert.equal(skippedReasons['repo'], 'contains-git');
    assert.equal(skippedReasons['sub/.git'], undefined);
    // with syncSecrets true, secret files are not reported as omitted
    const out2 = await capturePluginDataDir(dir, { syncSecrets: true });
    assert.equal(out2.skipped.some((s) => s.reason === 'secret-omitted'), false);
    // non-existent / missing dir is not present
    const none = await capturePluginDataDir(path.join(base, 'missing'));
    assert.equal(none.present, false);
  } finally {
    rmDir(base);
  }
});

test('resolvePluginDataDir finds plugin dirs and refuses reserved/self dirs', () => {
  const base = mkTemp('snap-resolve-');
  try {
    const home = path.join(base, 'home');
    fs.mkdirSync(path.join(home, 'p'), { recursive: true });
    fs.mkdirSync(path.join(home, '@scope', 'plug'), { recursive: true });
    fs.mkdirSync(path.join(home, 'dsh-config-sync'), { recursive: true });
    assert.equal(resolvePluginDataDir(home, 'p', path.join(home, 'dsh-config-sync')), path.join(home, 'p'));
    assert.equal(resolvePluginDataDir(home, '@scope/plug', path.join(home, 'dsh-config-sync')), path.join(home, '@scope', 'plug'));
    assert.equal(resolvePluginDataDir(home, 'dsh-config-sync', path.join(home, 'dsh-config-sync')), null);
    assert.equal(resolvePluginDataDir(home, 'profiles', path.join(home, 'dsh-config-sync')), null);
    assert.equal(resolvePluginDataDir(home, 'missing', path.join(home, 'dsh-config-sync')), null);
    assert.equal(targetPluginDataDir(home, 'p'), path.join(home, 'p'));
    assert.throws(() => targetPluginDataDir(home, 'profiles'), /保留/);
  } finally {
    rmDir(base);
  }
});

test('removePluginDataDir deletes plugin dirs and refuses self, reserved and symlink paths', () => {
  const base = mkTemp('snap-remove-');
  try {
    const home = path.join(base, 'home');
    const own = path.join(home, 'dsh-config-sync');
    fs.mkdirSync(path.join(home, 'p'), { recursive: true });
    fs.writeFileSync(path.join(home, 'p', 'data.txt'), 'x');
    fs.mkdirSync(path.join(home, '@scope', 'plug'), { recursive: true });
    const out = removePluginDataDir(home, 'p', own);
    assert.equal(out.removed, true);
    assert.equal(fs.existsSync(path.join(home, 'p')), false);
    assert.equal(removePluginDataDir(home, 'p', own).removed, false);
    assert.equal(removePluginDataDir(home, '@scope/plug', own).removed, true);
    assert.equal(fs.existsSync(path.join(home, '@scope', 'plug')), false);
    assert.throws(() => removePluginDataDir(home, 'dsh-config-sync', own), (e) => e.code === 'not-removable');
    fs.mkdirSync(path.join(home, 'logs'), { recursive: true });
    assert.equal(resolvePluginDataDir(home, 'logs', own), null);
    assert.equal(removePluginDataDir(home, 'logs', own).removed, false);
    assert.equal(fs.existsSync(path.join(home, 'logs')), true);

    const outside = path.join(base, 'outside');
    fs.mkdirSync(path.join(outside, 'plug'), { recursive: true });
    const link = path.join(home, '@link');
    fs.symlinkSync(outside, link, 'junction');
    try {
      assert.throws(() => removePluginDataDir(home, '@link/plug', own), (e) => e.code === 'unsafe-path');
      assert.equal(fs.existsSync(path.join(outside, 'plug')), true);
    } finally {
      try { fs.unlinkSync(link); } catch { /* ignore */ }
    }
  } finally {
    rmDir(base);
  }
});

test('captureLocalSnapshot builds public plugin list and includes dshVersion/device', async () => {
  const base = mkTemp('snap-full-');
  try {
    const home = path.join(base, 'home');
    const profileDir = path.join(home, 'profiles', 'desktop');
    fs.mkdirSync(profileDir, { recursive: true });
    fs.writeFileSync(path.join(profileDir, 'package.json'), JSON.stringify({ dependencies: { '@deepseek-ai/dsh': '0.4.0-rc.1' } }));
    fs.mkdirSync(path.join(home, 'p'), { recursive: true });
    fs.writeFileSync(path.join(home, 'p', 'x.txt'), 'x');
    const pm = makePluginManager([bundle('p', '1.0.0')]);
    const snap = await captureLocalSnapshot({
      pluginManager: pm,
      configEditor: makeConfigEditor([]),
      profileContext: { name: 'desktop', home, dir: profileDir },
      settings: { syncSecrets: false },
      device: { id: 'dev-1', name: 'host' },
      now: () => Date.UTC(2026, 0, 1),
    });
    assert.equal(snap.profile, 'desktop');
    assert.equal(snap.capturedAt, '2026-01-01T00:00:00.000Z');
    assert.equal(snap.dshVersion, '0.4.0-rc.1');
    assert.deepEqual(snap.device, { id: 'dev-1', name: 'host' });
    assert.deepEqual(publicPluginList(snap), [{ name: 'p', version: '1.0.0', spec: 'registry:p', sourceKind: 'registry', enabled: true }]);
    assert.ok(snap.data.p);
    assert.deepEqual(Object.keys(snap.data.p.files), ['x.txt']);
  } finally {
    rmDir(base);
  }
});

test('store: profile tree roundtrip writes/reads configs, data blobs and secrets envelope metadata', () => {
  const base = mkTemp('store-');
  try {
    const profileDir = path.join(base, 'profile');
    const buf = Buffer.from('hello remote');
    const files = { 'dir/a.txt': { content: buf, size: buf.length, kind: 'text', sha256: sha256Bytes(buf) } };
    const configs = {
      'p': buildConfigFile({
        plugin: 'p', pluginVersion: '1.0.0', capturedAt: 't',
        entries: {
          r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 1 }, secretPaths: [] },
          r2: { rowId: 'r2', moduleName: 'mod', effective: { a: 2 }, secretPaths: [], unsyncableReason: 'why' },
        },
      }),
    };
    const dataTree = buildDataTree({
      plugin: 'p', pluginVersion: '1.0.0', capturedAt: 't', files,
      secretFiles: { '.env': { size: 3, kind: 'text' } },
      secretsEnvelope: { v: 1, alg: 'aes-256-gcm', kdf: 'scrypt', salt: 's', iv: 'i', tag: 't', data: 'd' },
    });
    assert.equal(configs.p.entries.r2, undefined);
    assert.deepEqual(configs.p.entries.r1.secretPaths, []);
    assert.equal(dataTree.manifest.files.length, 2);
    assert.equal(dataTree.manifest.secretsFile, 'secrets.enc.json');
    const pluginsFile = {
      schemaVersion: 1, profile: 'desktop', capturedAt: 't', device: { id: 'd' }, dshVersion: '0.4.0-rc.1',
      plugins: [{ name: 'p', version: '1.0.0', spec: 'p@1.0.0', sourceKind: 'registry', enabled: true }],
    };
    writeProfileTree(profileDir, { pluginsFile, configs, data: { p: dataTree } });
    assert.equal(fs.existsSync(path.join(profileDir, configRelPath('p'))), true);
    assert.equal(fs.existsSync(path.join(profileDir, dataDirRelPath('p'), 'secrets.enc.json')), true);
    const remote = readProfileTree(profileDir);
    assert.equal(remote.exists, true);
    assert.equal(remote.profile, 'desktop');
    assert.equal(remote.plugins.length, 1);
    assert.deepEqual(remote.configs.p.entries.r1.effective, { a: 1 });
    assert.equal(remote.configs.p.secrets, null);
    assert.ok(remote.data.p);
    assert.equal(remote.data.p.filesByPath['dir/a.txt'].sha256, sha256Bytes(buf));
    assert.equal(remote.data.p.filesByPath['.env'].encrypted, true);
    assert.ok(remote.data.p.secretsEnvelope);
    const blob = readRemoteDataBlob(remote.data.p, 'dir/a.txt');
    assert.deepEqual(blob, buf);
    assert.equal(readRemoteDataBlob(remote.data.p, '../escape'), null);
    // empty/missing profile returns exists:false
    const missing = readProfileTree(path.join(base, 'missing'));
    assert.equal(missing.exists, false);
    assert.deepEqual(missing.plugins, []);
    // corrupt plugins.json yields corrupt-remote
    fs.writeFileSync(path.join(profileDir, 'plugins.json'), '{bad json');
    assert.throws(() => readProfileTree(profileDir), (e) => e.code === 'corrupt-remote');
  } finally {
    rmDir(base);
  }
});

test('store: device id is stable, baseline and last helpers are defensive', () => {
  const base = mkTemp('store-state-');
  try {
    const stateDir = path.join(base, 'state');
    const d1 = ensureDevice(stateDir, { hostname: 'h1' });
    const d2 = ensureDevice(stateDir, { hostname: 'h2' });
    assert.equal(d1.id, d2.id);
    assert.equal(d1.name, 'h1');
    const baseline = readBaseline(stateDir);
    assert.deepEqual(baseline, { schemaVersion: 1, profiles: {} });
    const prof = ensureProfileBaseline(baseline, 'desktop');
    const entry = ensureBasePlugin(prof, 'p');
    assert.deepEqual(entry, { version: null, spec: null, enabled: null, config: null, data: null });
    entry.version = '1.0.0';
    writeBaseline(stateDir, baseline);
    const reopened = readBaseline(stateDir);
    assert.equal(getProfileBaseline(reopened, 'desktop').plugins.p.version, '1.0.0');
    assert.equal(getProfileBaseline(reopened, 'other'), null);
    writeLast(stateDir, { remoteHead: 'abc' });
    assert.equal(readLast(stateDir).remoteHead, 'abc');
    fs.writeFileSync(path.join(stateDir, 'last.json'), '{bad');
    assert.deepEqual(readLast(stateDir), {});
    // malformed baseline falls back to empty
    fs.writeFileSync(path.join(stateDir, 'baseline.json'), JSON.stringify({ profiles: 'bad' }));
    assert.deepEqual(readBaseline(stateDir), { schemaVersion: 1, profiles: {} });
  } finally {
    rmDir(base);
  }
});