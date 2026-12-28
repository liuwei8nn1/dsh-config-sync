import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  summarizeChange, installPlugin, removePlugin, setPluginEnabled, upgradePlugin, hasPinnedCommit,
  applyConfig, keepLocalConfig, applyData,
} from '../lib/actions.js';
import { encryptEnvelope, configAad, dataAad, sanitizeConfig } from '../lib/secrets.js';
import { sha256Bytes } from '../lib/util.js';
import { publicEntries } from '../lib/compare.js';
import { mkTemp, rmDir, makePluginManager, makeConfigEditor, addConfigRow } from './helpers.js';

const NO = { plugins: {} };

test('summarizeChange normalizes applied/restart-required/overridden/pending/failed', () => {
  const applied = summarizeChange({ application: 'applied', target: 'p', version: '1.0.0', warnings: ['w'] });
  assert.equal(applied.ok, true);
  assert.equal(applied.pending, false);
  assert.equal(applied.message, '操作已完成。');
  assert.deepEqual(applied.warnings, ['w']);
  const restart = summarizeChange({ application: 'restart-required', target: 'p' });
  assert.equal(restart.ok, true);
  assert.equal(restart.restartRequired, true);
  assert.match(restart.message, /重启/);
  const overridden = summarizeChange({ application: 'overridden', target: 'p' });
  assert.equal(overridden.ok, true);
  assert.match(overridden.warnings.join(), /覆盖/);
  const pending = summarizeChange({ application: 'failed', pendingBuilds: ['esbuild', 42] });
  assert.equal(pending.ok, false);
  assert.equal(pending.pending, true);
  assert.deepEqual(pending.pendingBuilds, ['esbuild']);
  const failed = summarizeChange({ application: 'failed', error: { code: 'x', message: 'boom' } });
  assert.equal(failed.ok, false);
  assert.equal(failed.message, 'boom');
  const none = summarizeChange(null);
  assert.equal(none.error.code, 'no-result');
  const pendingWithoutError = summarizeChange({ application: 'failed', pendingBuilds: ['a'] });
  assert.match(pendingWithoutError.message, /批准/);
  const cancelled = summarizeChange({ application: 'cancelled', target: 'p' });
  assert.equal(cancelled.ok, false);
  assert.equal(cancelled.cancelled, true);
  assert.equal(cancelled.message, '操作已取消。');
  const longTail = summarizeChange({ application: 'failed', error: { code: 'x', message: `${'noise\n'.repeat(400)}ERR_PNPM_EPERM final` } });
  assert.match(longTail.message, /ERR_PNPM_EPERM final$/);
  assert.ok(longTail.message.length <= 1505);
  const diagnostic = summarizeChange({
    application: 'failed',
    error: { code: 'operation-error', diagnostic: 'Progress...\nERR_PNPM_NO_MATCHING_VERSION No matching version\nmore detail\n' },
    packageResult: { exitCode: 1, output: 'full output', logPath: '/tmp/pnpm.log' },
    registries: ['https://registry.npmjs.org/'],
  });
  assert.match(diagnostic.message, /ERR_PNPM_NO_MATCHING_VERSION/);
  assert.equal(diagnostic.packageResult.logPath, '/tmp/pnpm.log');
  assert.deepEqual(diagnostic.registries, ['https://registry.npmjs.org/']);
});

test('install/upgrade/remove/setEnabled validate inputs and pass approvedBuilds', async () => {
  const pm = makePluginManager([], {
    installBundle: (spec, options) => ({ application: 'applied', spec, response: { approvedBuilds: options.approvedBuilds } }),
    updateBundle: (name, version, options) => ({
      from: '1.0.0', to: version, result: { application: 'applied', target: name, version },
      restore: null, options,
    }),
  });
  const installed = await installPlugin({ pluginManager: pm, name: 'p', remote: { version: '1.2.3' }, approvedBuilds: ['b'] });
  assert.equal(installed.ok, true);
  assert.equal(installed.spec, 'p@1.2.3');
  assert.deepEqual(pm.calls[0].options.approvedBuilds, ['b']);
  assert.deepEqual(pm.calls[0].options.expected, { name: 'p', version: '1.2.3' });
  const withId = await installPlugin({ pluginManager: pm, name: 'p', remote: { version: '1.2.3' }, requestId: 'req-abcdef12' });
  assert.equal(withId.requestId, 'req-abcdef12');
  assert.equal(pm.calls.at(-1).options.requestId, 'req-abcdef12');
  await assert.rejects(installPlugin({ pluginManager: pm, name: '-bad' }), (e) => e.code === 'invalid-spec');
  await assert.rejects(installPlugin({ pluginManager: null, name: 'p' }), (e) => e.code === 'plugin-manager-unavailable');
  await assert.rejects(installPlugin({ pluginManager: pm, remote: {} }), (e) => e.code === 'invalid-request');

  assert.equal(hasPinnedCommit('git+https://x/repo.git#0123456789abcdef0123456789abcdef01234567'), true);
  assert.equal(hasPinnedCommit('p@1.0.0'), false);
  assert.equal(hasPinnedCommit(null), false);
  // upgrade registry uses version; git requires pinned commit
  const up = await upgradePlugin({
    pluginManager: pm, name: 'p', localBundle: { update: 'registry' }, remote: { version: '2.0.0', spec: 'p@2.0.0' },
  });
  assert.equal(up.ok, true);
  assert.equal(up.from, '1.0.0');
  assert.equal(up.to, '2.0.0');
  assert.equal(pm.calls.at(-1).fn, 'updateBundle');
  await assert.rejects(upgradePlugin({
    pluginManager: pm, name: 'p', localBundle: { update: 'git' }, remote: { version: '2.0.0', spec: 'git+https://x/repo.git#main' },
  }), (e) => e.code === 'manual-update-required');
  await assert.rejects(upgradePlugin({
    pluginManager: pm, name: 'p', remote: { spec: 'p@2.0.0' },
  }), (e) => e.code === 'not-upgradable');

  const removed = await removePlugin({ pluginManager: pm, name: 'p' });
  assert.equal(removed.ok, true);
  const enabled = await setPluginEnabled({ pluginManager: pm, name: 'p', enabled: true });
  assert.equal(enabled.ok, true);
  assert.equal(pm.calls.at(-1).enabled, true);
});

function baseSnapshots({
  localVersion = '1.0.0', remoteVersion = '1.0.0', localEffective = { a: 1 }, remoteEffective = { a: 2 },
  localRaw = null, remoteSecrets = null,
} = {}) {
  const local = {
    plugins: [{ name: 'p', version: localVersion, enabled: true, spec: 'p@' + localVersion, sourceKind: 'registry' }],
    configs: {
      p: {
        entries: {
          r1: {
            rowId: 'r1', moduleName: 'mod', effective: sanitizeConfig(localEffective).effective,
            secretPaths: sanitizeConfig(localEffective).secretPaths,
            ...(localRaw ? { rawEffective: localRaw } : {}),
          },
        },
      },
    },
    data: {},
  };
  const remote = {
    plugins: [{ name: 'p', version: remoteVersion, enabled: true, spec: 'p@' + remoteVersion, sourceKind: 'registry' }],
    configs: {
      p: {
        entries: {
          r1: {
            rowId: 'r1', moduleName: 'mod',
            effective: sanitizeConfig(remoteEffective).effective,
            secretPaths: sanitizeConfig(remoteEffective).secretPaths,
          },
        },
        ...(remoteSecrets ? { secrets: remoteSecrets } : {}),
      },
    },
    data: {},
  };
  return { local, remote, baseProfile: { plugins: { p: { config: publicEntries(local.configs.p) } } } };
}

test('applyConfig writes remote values and updates baseline only on success', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1 } });
  const editor = makeConfigEditor(rows);
  const { local, remote, baseProfile } = baseSnapshots();
  const res = await applyConfig({
    configEditor: editor, local, remote, baseProfile, plugin: 'p', mode: 'remote',
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { a: 2 });
  assert.deepEqual(res.appliedEntries, ['r1']);
  assert.deepEqual(baseProfile.plugins.p.config, publicEntries(remote.configs.p));
  assert.equal(editor.calls.length, 1);
});

test('applyConfig clears local override when remote config is missing; merge-root-local and keepLocalConfig work', async () => {
  const makeLocal = () => ({
    plugins: [{ name: 'p', version: '1.0.0', enabled: true, spec: 'p@1.0.0', sourceKind: 'registry' }],
    configs: {
      p: {
        entries: {
          r1: {
            rowId: 'r1', moduleName: 'mod',
            effective: sanitizeConfig({ a: 1 }).effective,
            secretPaths: sanitizeConfig({ a: 1 }).secretPaths,
            rawEffective: { a: 1 },
          },
        },
      },
    },
    data: {},
  });
  const remote = {
    plugins: [{ name: 'p', version: '1.0.0', enabled: true, spec: 'p@1.0.0', sourceKind: 'registry' }],
    configs: {},
    data: {},
  };
  // remote deleted config: "use remote" removes local override (restores inherited default)
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1 }, inherited: { def: true } });
  const editor = makeConfigEditor(rows);
  const baseProfile = { plugins: { p: { config: null } } };
  const res = await applyConfig({
    configEditor: editor, local: makeLocal(), remote, baseProfile, plugin: 'p', mode: 'remote', allowLocalOverwrite: true,
  });
  assert.equal(res.ok, true);
  assert.deepEqual(res.clearedEntries, ['r1']);
  assert.deepEqual(rows[0].override, { def: true });
  assert.equal(baseProfile.plugins.p.config, null);
  assert.equal(editor.calls.length, 1);

  // merge with root choice "local" keeps the local row and only aligns baseline
  const rows2 = [];
  addConfigRow(rows2, { id: 'r1', moduleName: 'mod', override: { a: 1 }, inherited: { def: true } });
  const editor2 = makeConfigEditor(rows2);
  const baseProfile2 = { plugins: {} };
  const res2 = await applyConfig({
    configEditor: editor2, local: makeLocal(), remote, baseProfile: baseProfile2, plugin: 'p', mode: 'merge',
    fieldChoices: { r1: { '': 'local' } }, allowLocalOverwrite: true,
  });
  assert.equal(res2.ok, true);
  assert.deepEqual(res2.keptEntries, ['r1']);
  assert.deepEqual(rows2[0].override, { a: 1 });
  assert.equal(editor2.calls.length, 0);
  assert.equal(baseProfile2.plugins.p.config, null);

  // keepLocalConfig works when remote has no config
  const baseProfile3 = { plugins: { p: { config: null } } };
  const kept = keepLocalConfig({ local: makeLocal(), remote, baselineProfile: baseProfile3, plugin: 'p' });
  assert.equal(kept.ok, true);
  assert.equal(baseProfile3.plugins.p.config, null);
});

test('applyConfig merge honors fieldChoices local/remote per pointer', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1, b: 2 } });
  const editor = makeConfigEditor(rows);
  const { local, remote, baseProfile } = baseSnapshots({ localEffective: { a: 1, b: 2 }, remoteEffective: { a: 3, b: 4 } });
  baseProfile.plugins.p.config.r1.effective = { a: 0, b: 0 };
  const res = await applyConfig({
    configEditor: editor, local, remote, baseProfile, plugin: 'p', mode: 'merge', allowLocalOverwrite: true,
    fieldChoices: { r1: { '/a': 'local', '/b': 'remote' } },
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { a: 1, b: 4 });
});

test('applyConfig refuses version mismatch without explicit override and refuses conflicts without overwrite', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1 } });
  const editor = makeConfigEditor(rows);
  const mismatch = baseSnapshots({ localVersion: '1.0.0', remoteVersion: '2.0.0' });
  await assert.rejects(applyConfig({
    configEditor: editor, local: mismatch.local, remote: mismatch.remote, baseProfile: { plugins: {} }, plugin: 'p',
  }), (e) => e.code === 'version-conflict');
  const conflict = baseSnapshots({ localEffective: { a: 1 }, remoteEffective: { a: 2 } });
  await assert.rejects(applyConfig({
    configEditor: editor, local: conflict.local, remote: conflict.remote, baseProfile: { plugins: {} }, plugin: 'p',
  }), (e) => e.code === 'conflict');
  const allowed = await applyConfig({
    configEditor: editor, local: mismatch.local, remote: mismatch.remote, baseProfile: { plugins: {} }, plugin: 'p',
    allowVersionMismatch: true, allowLocalOverwrite: true,
  });
  assert.equal(allowed.ok, true);
});

test('applyConfig handles encrypted secrets: passphrase, local fallback, and missing remote secret', async () => {
  const pass = 'pw';
  const secretEnvelope = encryptEnvelope({ r1: { apiKey: 'remote-secret' } }, pass, configAad('p'));
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { apiKey: 'local-secret', model: 'm1' } });
  const editor = makeConfigEditor(rows);
  const snapshot = baseSnapshots({
    localEffective: { apiKey: 'local-secret', model: 'm1' },
    remoteEffective: { apiKey: { $dshSyncSecret: true }, model: 'm2' },
    localRaw: { apiKey: 'local-secret', model: 'm1' },
    remoteSecrets: secretEnvelope,
  });
  const freshBase = () => ({ plugins: { p: { config: publicEntries(snapshot.local.configs.p) } } });
  // with correct passphrase + explicit field choice remote, remote secret is written
  const res = await applyConfig({
    configEditor: editor, local: snapshot.local, remote: snapshot.remote, baseProfile: freshBase(),
    plugin: 'p', passphrase: pass, fieldChoices: { r1: { '/apiKey': 'remote' } },
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { apiKey: 'remote-secret', model: 'm2' });
  // wrong passphrase fails loudly
  await assert.rejects(applyConfig({
    configEditor: editor, local: snapshot.local, remote: snapshot.remote, baseProfile: freshBase(),
    plugin: 'p', passphrase: 'wrong',
  }), (e) => e.code === 'bad-passphrase');
  // no passphrase: keep local raw secret and warn
  rows[0].override = { apiKey: 'local-secret', model: 'm1' };
  const kept = await applyConfig({
    configEditor: editor, local: snapshot.local, remote: snapshot.remote, baseProfile: freshBase(), plugin: 'p',
  });
  assert.equal(kept.ok, true);
  assert.deepEqual(rows[0].override, { apiKey: 'local-secret', model: 'm2' });
  assert.match(kept.warnings.join(), /口令/);

  // no local raw secret and no passphrase -> passphrase-required
  const noLocal = baseSnapshots({
    localEffective: { model: 'm1' }, remoteEffective: { apiKey: { $dshSyncSecret: true }, model: 'm2' },
    remoteSecrets: secretEnvelope,
  });
  const rows2 = [];
  addConfigRow(rows2, { id: 'r1', moduleName: 'mod', override: { model: 'm1' } });
  await assert.rejects(applyConfig({
    configEditor: makeConfigEditor(rows2), local: noLocal.local, remote: noLocal.remote, baseProfile: noLocal.baseProfile, plugin: 'p',
  }), (e) => e.code === 'passphrase-required');

  // remote has no envelope and no local secret: drop field with warning, never write marker
  const noEnvelope = baseSnapshots({
    localEffective: { model: 'm1' }, remoteEffective: { apiKey: { $dshSyncSecret: true }, model: 'm2' },
  });
  const rows3 = [];
  addConfigRow(rows3, { id: 'r1', moduleName: 'mod', override: { model: 'm1' } });
  const dropped = await applyConfig({
    configEditor: makeConfigEditor(rows3), local: noEnvelope.local, remote: noEnvelope.remote, baseProfile: noEnvelope.baseProfile, plugin: 'p',
  });
  assert.equal(dropped.ok, true);
  assert.deepEqual(rows3[0].override, { model: 'm2' });
  assert.match(dropped.warnings.join(), /移除/);
});

test('applyConfig returns ok:false without updating baseline when rows are missing or edits fail', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'other', moduleName: 'mod' });
  const { local, remote, baseProfile } = baseSnapshots();
  const originalConfig = JSON.stringify(baseProfile.plugins.p.config);
  const res = await applyConfig({
    configEditor: makeConfigEditor(rows), local, remote, baseProfile, plugin: 'p',
  });
  assert.equal(res.ok, false);
  assert.equal(res.error.code, 'apply-config-failed');
  assert.equal(res.baselineUpdated, false);
  assert.equal(JSON.stringify(baseProfile.plugins.p.config), originalConfig);

  const rows2 = [];
  addConfigRow(rows2, { id: 'r1', moduleName: 'mod', override: { a: 1 } });
  const failing = makeConfigEditor(rows2, { editRow: () => { throw new Error('edit failed'); } });
  const failed = await applyConfig({
    configEditor: failing, local, remote, baseProfile: baseSnapshots().baseProfile, plugin: 'p',
  });
  assert.equal(failed.ok, false);
  assert.match(failed.entryErrors[0].message, /edit failed/);
  await assert.rejects(applyConfig({
    configEditor: null, local, remote, baseProfile, plugin: 'p',
  }), (e) => e.code === 'config-editor-unavailable');
});

test('keepLocalConfig writes no rows and records version resolution in baseline', () => {
  const { local, remote } = baseSnapshots({ localVersion: '1.0.0', remoteVersion: '2.0.0' });
  const baseProfile = { plugins: {} };
  const res = keepLocalConfig({ local, remote, baseProfile, plugin: 'p' });
  assert.equal(res.ok, true);
  assert.equal(res.baselineUpdated, true);
  const entry = baseProfile.plugins.p;
  assert.deepEqual(entry.config, publicEntries(remote.configs.p));
  assert.equal(entry.configResolution.localVersion, '1.0.0');
  assert.equal(entry.configResolution.remoteVersion, '2.0.0');
  assert.equal(typeof entry.configResolution.localConfigHash, 'string');
  assert.equal(typeof entry.configResolution.remoteConfigHash, 'string');
});

function dataSnapshot(plugin = 'p', files = {}, remoteFiles = {}, { base = null, secretsEnvelope = null } = {}, baseDir = null) {
  const remoteData = {
    manifest: { files: Object.entries(remoteFiles).map(([p]) => ({ path: p, encrypted: false })) },
    filesByPath: {},
    dir: baseDir,
    secretsEnvelope,
  };
  for (const [rel, content] of Object.entries(remoteFiles)) {
    const buf = Buffer.from(content);
    if (rel.startsWith('$enc:')) {
      remoteData.filesByPath[rel.slice(5)] = { encrypted: true, size: buf.length, kind: 'text' };
      continue;
    }
    if (baseDir) {
      const target = path.join(baseDir, 'files', ...rel.split('/'));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, buf);
    }
    remoteData.filesByPath[rel] = { sha256: sha256Bytes(buf), size: buf.length, kind: 'text' };
  }
  const localFiles = {};
  for (const [rel, content] of Object.entries(files)) {
    const buf = Buffer.from(content);
    localFiles[rel] = { sha256: sha256Bytes(buf), size: buf.length, kind: 'text' };
  }
  const localData = { files: localFiles, secretFiles: {} };
  const local = {
    plugins: [{ name: plugin, version: '1.0.0', enabled: true, spec: `${plugin}@1.0.0`, sourceKind: 'registry' }],
    data: { [plugin]: localData },
  };
  const remote = {
    plugins: [{ name: plugin, version: '1.0.0', enabled: true, spec: `${plugin}@1.0.0`, sourceKind: 'registry' }],
    data: { [plugin]: remoteData },
  };
  const baseProfile = { plugins: {} };
  if (base) {
    baseProfile.plugins[plugin] = { data: base };
  }
  return { local, remote, baseProfile };
}

test('applyData writes remote files, deletes remotely-deleted files, backs up and updates baseline', async () => {
  const base = mkTemp('apply-data-');
  try {
    const dshHome = path.join(base, 'home');
    const pluginDir = path.join(dshHome, 'p');
    const remoteDir = path.join(base, 'remote');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.writeFileSync(path.join(pluginDir, 'old.txt'), 'old');
    fs.mkdirSync(path.join(pluginDir, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(pluginDir, 'sub', 'keep.txt'), 'keep');
    const ownDataDir = path.join(dshHome, 'dsh-config-sync');
    const oldHash = sha256Bytes(Buffer.from('old'));
    const keepHash = sha256Bytes(Buffer.from('keep'));
    const snap = dataSnapshot('p', { 'old.txt': 'old', 'sub/keep.txt': 'keep' }, { 'new/dir.txt': 'hello' }, {
      base: { 'old.txt': oldHash },
    }, remoteDir);
    const res = await applyData({
      dshHome, ownDataDir, local: snap.local, remote: snap.remote, baseProfile: snap.baseProfile,
      plugin: 'p', now: () => Date.UTC(2026, 0, 2, 3, 4, 5),
    });
    assert.equal(res.ok, true);
    assert.deepEqual(res.written, ['new/dir.txt']);
    assert.deepEqual(res.deleted, ['old.txt']);
    assert.equal(fs.readFileSync(path.join(pluginDir, 'new', 'dir.txt'), 'utf8'), 'hello');
    assert.equal(fs.existsSync(path.join(pluginDir, 'old.txt')), false);
    assert.equal(fs.readFileSync(path.join(pluginDir, 'sub', 'keep.txt'), 'utf8'), 'keep');
    assert.ok(res.backupDir && fs.existsSync(res.backupDir));
    assert.equal(fs.readFileSync(path.join(res.backupDir, 'files', 'old.txt'), 'utf8'), 'old');
    assert.ok(fs.existsSync(path.join(res.backupDir, 'metadata.json')));
    assert.deepEqual(snap.baseProfile.plugins.p.data, { 'new/dir.txt': sha256Bytes(Buffer.from('hello')) });
    assert.equal(res.baselineUpdated, true);
  } finally {
    rmDir(base);
  }
});

test('applyData resolves conflicts/merged content and rejects unsafe merges or unresolved conflicts', async () => {
  const base = mkTemp('apply-data2-');
  try {
    const dshHome = path.join(base, 'home');
    const pluginDir = path.join(dshHome, 'q');
    const remoteDir = path.join(base, 'remote');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.writeFileSync(path.join(pluginDir, 'note.txt'), 'local edit');
    const snap = dataSnapshot('q', { 'note.txt': 'local edit' }, { 'note.txt': 'remote edit' }, { base: null }, remoteDir);
    fs.writeFileSync(path.join(pluginDir, 'note.txt'), 'local edit');
    // conflict without explicit choice
    await assert.rejects(applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local: snap.local, remote: snap.remote,
      baseProfile: snap.baseProfile, plugin: 'q', fileChoices: {},
    }), (e) => e.code === 'conflict-unresolved');
    // explicit merged content wins
    const merged = Buffer.from('merged content\n').toString('base64');
    const res = await applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local: snap.local, remote: snap.remote,
      baseProfile: snap.baseProfile, plugin: 'q', fileChoices: { 'note.txt': { choice: 'merged', contentBase64: merged } },
    });
    assert.equal(res.ok, true);
    assert.equal(fs.readFileSync(path.join(pluginDir, 'note.txt'), 'utf8'), 'merged content\n');
    assert.deepEqual(res.written, ['note.txt']);
    // invalid base64 rejected
    await assert.rejects(applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local: snap.local, remote: snap.remote,
      baseProfile: snap.baseProfile, plugin: 'q',
      fileChoices: { 'note.txt': { choice: 'merged', contentBase64: '***not base64***' } },
    }), (e) => e.code === 'invalid-merge');
  } finally {
    rmDir(base);
  }
});

test('applyData requires passphrase for encrypted remote files and refuses when secret sync disabled', async () => {
  const base = mkTemp('apply-data3-');
  try {
    const dshHome = path.join(base, 'home');
    const pluginDir = path.join(dshHome, 'r');
    const remoteDir = path.join(base, 'remote');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.mkdirSync(path.join(remoteDir, 'files'), { recursive: true });
    const pass = 'pw';
    const secretContent = Buffer.from('TOP_SECRET=1');
    const env = encryptEnvelope({
      '.env': { contentBase64: secretContent.toString('base64'), sha256: sha256Bytes(secretContent), size: secretContent.length },
    }, pass, dataAad('r'));
    const remote = {
      plugins: [{ name: 'r', version: '1.0.0', enabled: true, spec: 'r@1.0.0', sourceKind: 'registry' }],
      data: {
        r: {
          manifest: { files: [{ path: '.env', encrypted: true, size: secretContent.length, kind: 'text' }] },
          filesByPath: { '.env': { encrypted: true, size: secretContent.length, kind: 'text' } },
          dir: remoteDir,
          secretsEnvelope: env,
        },
      },
    };
    const local = { plugins: [{ name: 'r', version: '1.0.0', enabled: true, spec: 'r@1.0.0', sourceKind: 'registry' }], data: {} };
    const baseProfile = { plugins: {} };
    await assert.rejects(applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local, remote, baseProfile, plugin: 'r',
      passphrase: pass, syncSecrets: false,
    }), (e) => e.code === 'secret-sync-disabled');
    await assert.rejects(applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local, remote, baseProfile, plugin: 'r',
      passphrase: '', syncSecrets: true,
    }), (e) => e.code === 'passphrase-required');
    await assert.rejects(applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local, remote, baseProfile, plugin: 'r',
      passphrase: 'wrong', syncSecrets: true,
    }), (e) => e.code === 'bad-passphrase');
    const ok = await applyData({
      dshHome, ownDataDir: path.join(dshHome, 'dsh-config-sync'), local, remote, baseProfile, plugin: 'r',
      passphrase: pass, syncSecrets: true,
    });
    assert.equal(ok.ok, true);
    assert.equal(fs.readFileSync(path.join(pluginDir, '.env'), 'utf8'), 'TOP_SECRET=1');
    // secret hashes are never stored in baseline
    assert.equal(baseProfile.plugins.r.data, null);
  } finally {
    rmDir(base);
  }
});