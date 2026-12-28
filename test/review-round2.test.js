// Regression tests for the second review round (commit 9c19e5e follow-up).
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkTemp, rmDir, initBareRemote, initProfileEnv, makePluginManager, makeConfigEditor,
  addConfigRow, makeService, bundle,
} from './helpers.js';
import { syncFromRemote } from '../lib/git.js';
import { comparePlugins, publicEntries } from '../lib/compare.js';
import { applyConfig, applyData } from '../lib/actions.js';
import {
  BUILTIN_SOURCE_ID, ACP_SOURCE_ID, applyBuiltinSettings, captureAcpStorageSettings,
} from '../lib/settings.js';
import { buildDataTree, writeProfileTree } from '../lib/store.js';
import { encryptEnvelope, configAad, sanitizeConfig } from '../lib/secrets.js';
import { sha256Bytes } from '../lib/util.js';

const pluginRec = { name: 'p', version: '1.0.0', spec: 'registry:p', sourceKind: 'registry', enabled: true };
const modRec = { name: 'mod', version: '1.0.0', spec: 'registry:mod', sourceKind: 'registry', enabled: true };

test('cache workdir is a plugin-owned hashed subdirectory; switching remotes never deletes user files', async () => {
  const base = mkTemp('review2-cache-');
  try {
    const { url } = initBareRemote(base);
    const other = initBareRemote(path.join(base, 'other'));
    const env = initProfileEnv(path.join(base, 'env'));
    const proj = path.join(base, 'my-project');
    fs.mkdirSync(proj, { recursive: true });
    fs.writeFileSync(path.join(proj, 'main.java'), 'class Main {}');
    const svc = makeService(env, { gitUrl: url, cacheDir: proj });
    const wd = svc.workdir();
    assert.notEqual(path.resolve(wd), path.resolve(proj));
    assert.match(path.relative(proj, wd).replace(/\\/g, '/'), /^dsh-config-sync\/repo-[0-9a-f]{12}$/);
    assert.equal((await syncFromRemote({ workdir: wd, remoteUrl: url, branch: 'main' })).cloned, true);
    assert.equal((await syncFromRemote({ workdir: wd, remoteUrl: other.url, branch: 'main' })).cloned, true);
    assert.equal(fs.readFileSync(path.join(proj, 'main.java'), 'utf8'), 'class Main {}');
    // Different remote URLs get different cache directories.
    const svc2 = makeService(env, { gitUrl: other.url, cacheDir: proj });
    assert.notEqual(svc2.workdir(), wd);
  } finally {
    rmDir(base);
  }
});

test('syncFromRemote into a remote branch that does not exist starts empty instead of inheriting old files', async () => {
  const base = mkTemp('review2-orphan-');
  try {
    const { url } = initBareRemote(base);
    const workdir = path.join(base, 'work');
    await syncFromRemote({ workdir, remoteUrl: url, branch: 'main' });
    assert.equal(fs.existsSync(path.join(workdir, 'README.md')), true);
    const r = await syncFromRemote({ workdir, remoteUrl: url, branch: 'feature/new' });
    assert.equal(r.remoteHead, null);
    assert.equal(r.head, null);
    assert.equal(fs.existsSync(path.join(workdir, 'README.md')), false);
  } finally {
    rmDir(base);
  }
});

test('plugin absent from remote list is local-changed, and apply refuses to delete local config/data', async () => {
  const base = mkTemp('review2-missing-plugin-');
  try {
    const local = {
      plugins: [pluginRec],
      configs: {
        p: { entries: { r1: { rowId: 'r1', moduleName: 'p', effective: { a: 1 }, secretPaths: [], rawEffective: { a: 1 } } } },
      },
      data: {
        p: { present: true, incomplete: false, files: { 'a.txt': { sha256: 'h1', size: 1, kind: 'text' } }, secretFiles: {} },
      },
    };
    const remote = { exists: true, plugins: [], configs: {}, data: {}, settings: {} };
    const baselineProfile = {
      plugins: {
        p: {
          config: { r1: { rowId: 'r1', moduleName: 'p', effective: { a: 1 } } },
          data: { 'a.txt': 'h1' },
        },
      },
    };
    const { rows } = comparePlugins({ local, remote, baselineProfile, encryptionEnabled: true });
    const row = rows.find((r) => r.name === 'p');
    assert.equal(row.config.state, 'local-changed');
    assert.equal(row.data.state, 'local-changed');
    assert.equal(row.actions.applyConfig, false);
    assert.equal(row.actions.applyData, false);

    const editorRows = [];
    addConfigRow(editorRows, { id: 'r1', moduleName: 'p', override: { a: 1 } });
    const editor = makeConfigEditor(editorRows);
    const baseProfile = JSON.parse(JSON.stringify(baselineProfile));
    await assert.rejects(
      () => applyConfig({
        configEditor: editor, localSnapshot: local, remoteSnapshot: remote,
        baselineProfile: baseProfile, plugin: 'p', mode: 'remote', allowLocalOverwrite: true,
      }),
      (e) => e.code === 'not-in-remote',
    );
    assert.deepEqual(editorRows[0].override, { a: 1 });
    await assert.rejects(
      () => applyData({
        dshHome: path.join(base, 'dsh'), ownDataDir: path.join(base, 'own'),
        localSnapshot: local, remoteSnapshot: remote, baselineProfile: baseProfile,
        plugin: 'p', fileChoices: {}, now: () => 0,
      }),
      (e) => e.code === 'not-in-remote',
    );
  } finally {
    rmDir(base);
  }
});

test('applyData refuses to overwrite local files that were not part of the local snapshot', async () => {
  const base = mkTemp('review2-incomplete-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const dataDir = path.join(env.dshHome, 'p');
    fs.mkdirSync(dataDir, { recursive: true });
    const original = 'x'.repeat(2 * 1024 * 1024 + 1);
    fs.writeFileSync(path.join(dataDir, 'prefs.txt'), original);

    const remoteRoot = path.join(base, 'remote-data');
    fs.mkdirSync(path.join(remoteRoot, 'files'), { recursive: true });
    const content = Buffer.from('remote\n');
    const tree = buildDataTree({
      plugin: 'p', pluginVersion: '1.0.0', capturedAt: 't',
      files: { 'prefs.txt': { content, size: content.length, kind: 'text', sha256: sha256Bytes(content) } },
    });
    fs.writeFileSync(path.join(remoteRoot, 'files', 'prefs.txt'), content);
    const remoteSnapshot = {
      plugins: [pluginRec],
      configs: {},
      data: {
        p: {
          manifest: tree.manifest,
          filesByPath: { 'prefs.txt': { path: 'prefs.txt', size: content.length, kind: 'text', sha256: sha256Bytes(content) } },
          dir: remoteRoot,
          secretsEnvelope: null,
        },
      },
    };
    const baseProfile = { plugins: {} };
    // Case 1: incomplete local capture (oversized file skipped) -> uncaptured file exists on disk.
    const localIncomplete = {
      plugins: [pluginRec],
      configs: {},
      data: { p: { present: true, incomplete: true, files: {}, secretFiles: {}, skipped: [{ path: 'prefs.txt', reason: 'file-too-large' }] } },
    };
    await assert.rejects(
      () => applyData({
        dshHome: env.dshHome, ownDataDir: env.ownDataDir,
        localSnapshot: localIncomplete, remoteSnapshot, baselineProfile: baseProfile,
        plugin: 'p', now: () => 0,
      }),
      (e) => e.code === 'local-data-uncaptured' && e.details && e.details.path === 'prefs.txt',
    );
    assert.equal(fs.readFileSync(path.join(dataDir, 'prefs.txt'), 'utf8'), original);
    // Case 2: plugin not installed locally but its data dir still exists.
    const localMissingPlugin = { plugins: [], configs: {}, data: {} };
    await assert.rejects(
      () => applyData({
        dshHome: env.dshHome, ownDataDir: env.ownDataDir,
        localSnapshot: localMissingPlugin, remoteSnapshot, baselineProfile: baseProfile,
        plugin: 'p', now: () => 0,
      }),
      (e) => e.code === 'local-data-uncaptured',
    );
    assert.equal(fs.readFileSync(path.join(dataDir, 'prefs.txt'), 'utf8'), original);
  } finally {
    rmDir(base);
  }
});

test('applyConfig does not clear local rows when a remote row cannot be applied', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'old-row', moduleName: 'mod', override: { keep: 1 } });
  const editor = makeConfigEditor(rows);
  const local = {
    plugins: [modRec],
    configs: {
      mod: { entries: { 'old-row': { rowId: 'old-row', moduleName: 'mod', effective: { keep: 1 }, secretPaths: [], rawEffective: { keep: 1 } } } },
    },
    data: {},
  };
  const remote = {
    plugins: [modRec],
    configs: {
      mod: { entries: { 'new-row': { rowId: 'new-row', moduleName: 'mod', effective: { b: 2 }, secretPaths: [] } } },
    },
    data: {},
  };
  const baseProfile = { plugins: { mod: { config: publicEntries(local.configs.mod) } } };
  const res = await applyConfig({
    configEditor: editor, local, remote, baseProfile, plugin: 'mod', mode: 'remote', allowLocalOverwrite: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.error.code, 'apply-config-failed');
  assert.deepEqual(res.appliedEntries, []);
  assert.deepEqual(res.clearedEntries, []);
  assert.deepEqual(rows[0].override, { keep: 1 });
  assert.equal(editor.calls.filter((c) => c.fn === 'editRow').length, 0);
});

test('applyConfig rolls back earlier edits when a later edit fails', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1 } });
  addConfigRow(rows, { id: 'r2', moduleName: 'mod', override: { b: 1 } });
  const editor = makeConfigEditor(rows, {
    editRow: (entry, compute) => {
      if (entry.options.id === 'r2') throw new Error('editor boom');
      const row = rows.find((r) => r.entry === entry);
      const base = row.override && Object.keys(row.override).length > 0 ? row.override : row.inherited;
      row.override = compute(base, row.inherited || {});
      return row.override;
    },
  });
  const local = {
    plugins: [modRec],
    configs: { mod: { entries: {
      r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 1 }, secretPaths: [], rawEffective: { a: 1 } },
      r2: { rowId: 'r2', moduleName: 'mod', effective: { b: 1 }, secretPaths: [], rawEffective: { b: 1 } },
    } } },
    data: {},
  };
  const remote = {
    plugins: [modRec],
    configs: { mod: { entries: {
      r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 2 }, secretPaths: [] },
      r2: { rowId: 'r2', moduleName: 'mod', effective: { b: 2 }, secretPaths: [] },
    } } },
    data: {},
  };
  const baseProfile = { plugins: { mod: { config: publicEntries(local.configs.mod) } } };
  const res = await applyConfig({
    configEditor: editor, local, remote, baseProfile, plugin: 'mod', mode: 'remote', allowLocalOverwrite: true,
  });
  assert.equal(res.ok, false);
  assert.deepEqual(rows[0].override, { a: 1 });
  assert.deepEqual(rows[1].override, { b: 1 });
});

test('applyBuiltinSettings does not clear local rows when a remote row is missing', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'old-row', moduleName: '@deepseek-ai/mod', override: { keep: 1 } });
  const editor = makeConfigEditor(rows);
  const localCfg = {
    entries: { 'old-row': { rowId: 'old-row', moduleName: '@deepseek-ai/mod', effective: { keep: 1 }, secretPaths: [], rawEffective: { keep: 1 } } },
  };
  const remoteCfg = {
    entries: { 'new-row': { rowId: 'new-row', moduleName: '@deepseek-ai/mod', effective: { b: 2 }, secretPaths: [] } },
  };
  const res = await applyBuiltinSettings({
    configEditor: editor,
    localSnapshot: { settings: { [BUILTIN_SOURCE_ID]: localCfg } },
    remoteSnapshot: { settings: { [BUILTIN_SOURCE_ID]: remoteCfg } },
    baselineProfile: { plugins: {}, settings: { [BUILTIN_SOURCE_ID]: { config: publicEntries(localCfg) } } },
    mode: 'remote',
    allowLocalOverwrite: true,
  });
  assert.equal(res.ok, false);
  assert.deepEqual(res.appliedEntries, []);
  assert.deepEqual(rows[0].override, { keep: 1 });
  assert.equal(editor.calls.filter((c) => c.fn === 'editRow').length, 0);
});

test('captureAcpStorageSettings reports a read error as unsyncable instead of no local settings', () => {
  const base = mkTemp('review2-acp-');
  try {
    fs.mkdirSync(path.join(base, 'storages', 'acp_settings.json'), { recursive: true });
    const out = captureAcpStorageSettings({ dshHome: base });
    const entry = out.entries['settings.overrides'];
    assert.ok(entry, 'expected the ACP row to be present as unsyncable');
    assert.match(entry.unsyncableReason, /无法读取 acp_settings\.json/);
    assert.equal(out.storage.exists, false);
  } finally {
    rmDir(base);
  }
});

test('merge keeps a remote-added row out when the user explicitly chose local', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1 } });
  addConfigRow(rows, { id: 'r2', moduleName: 'mod', override: {} });
  const editor = makeConfigEditor(rows);
  const local = {
    plugins: [modRec],
    configs: { mod: { entries: { r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 1 }, secretPaths: [], rawEffective: { a: 1 } } } } },
    data: {},
  };
  const remote = {
    plugins: [modRec],
    configs: {
      mod: { entries: {
        r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 1 }, secretPaths: [] },
        r2: { rowId: 'r2', moduleName: 'mod', effective: { b: 2 }, secretPaths: [] },
      } },
    },
    data: {},
  };
  const baseProfile = { plugins: {} }; // No baseline, so the added module requires a choice.
  const res = await applyConfig({
    configEditor: editor, local, remote, baseProfile, plugin: 'mod', mode: 'merge',
    fieldChoices: { r2: { '': 'local' } }, allowLocalOverwrite: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.appliedEntries.includes('r2'), false);
  assert.deepEqual(rows[1].override, {});
  assert.equal(editor.calls.some((c) => c.fn === 'editRow' && c.id === 'r2'), false);
});

test('remote apply uses the remote secret when the passphrase decrypts it', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r', moduleName: 'mod', override: { apiKey: 'local-secret', model: 'local' } });
  const editor = makeConfigEditor(rows);
  const local = {
    plugins: [modRec],
    configs: {
      mod: { entries: { r: {
        rowId: 'r', moduleName: 'mod', effective: { apiKey: { $dshSyncSecret: true }, model: 'local' },
        secretPaths: ['/apiKey'], rawEffective: { apiKey: 'local-secret', model: 'local' },
      } } },
    },
    data: {},
  };
  const san = sanitizeConfig({ apiKey: 'remote-secret', model: 'remote' });
  const remote = {
    plugins: [modRec],
    configs: {
      mod: {
        entries: { r: { rowId: 'r', moduleName: 'mod', effective: san.effective, secretPaths: san.secretPaths } },
        secrets: encryptEnvelope({ r: { apiKey: 'remote-secret' } }, 'pw', configAad('mod')),
      },
    },
    data: {},
  };
  const baseProfile = { plugins: { mod: { config: publicEntries(local.configs.mod) } } };
  const res = await applyConfig({
    configEditor: editor, local, remote, baseProfile, plugin: 'mod', mode: 'remote',
    allowLocalOverwrite: true, passphrase: 'pw',
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { apiKey: 'remote-secret', model: 'remote' });
});

test('diff-apply rejects a stale diff stamp and accepts a fresh one; target change drops the cached remote', async () => {
  const base = mkTemp('review2-stamp-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const rows = [];
    addConfigRow(rows, { id: 'r1', moduleName: 'p', override: { model: 'local-v1' } });
    const editor = makeConfigEditor(rows);
    const pm = makePluginManager([bundle('p', '1.0.0', { rows: [{ rowId: 'r1' }] })]);
    const svc = makeService(env, {
      pluginManager: () => pm, configEditor: () => editor,
      saveSettings: async () => {},
    });
    const profDir = svc.remoteProfileDir();
    fs.mkdirSync(profDir, { recursive: true });
    writeProfileTree(profDir, {
      pluginsFile: { schemaVersion: 1, profile: 'desktop', capturedAt: 't', plugins: [pluginRec] },
      configs: {
        p: {
          schemaVersion: 1, plugin: 'p', pluginVersion: '1.0.0', capturedAt: 't',
          entries: { r1: { rowId: 'r1', moduleName: 'p', effective: { model: 'remote-v1' }, secretPaths: [] } },
        },
      },
      data: {},
      settings: {},
    });
    const d1 = await svc.diff({ plugin: 'p' });
    assert.equal(typeof d1.diff.stamp.local, 'string');
    assert.equal(typeof d1.diff.stamp.remote, 'string');
    // Local changes after the diff was opened.
    rows[0].override = { model: 'local-v2' };
    await assert.rejects(
      () => svc.performAction({
        action: 'apply-config', plugin: 'p', mode: 'remote', allowLocalOverwrite: true, expectedStamp: d1.diff.stamp,
      }),
      (e) => e.code === 'diff-stale' && e.status === 409,
    );
    assert.deepEqual(rows[0].override, { model: 'local-v2' });
    // Re-open the diff: the fresh stamp is accepted.
    const d2 = await svc.diff({ plugin: 'p' });
    assert.notEqual(d2.diff.stamp.local, d1.diff.stamp.local);
    const applied = await svc.performAction({
      action: 'apply-config', plugin: 'p', mode: 'remote', allowLocalOverwrite: true, expectedStamp: d2.diff.stamp,
    });
    assert.equal(applied.ok, true);
    assert.deepEqual(rows[0].override, { model: 'remote-v1' });

    // Switching the sync target clears the cached remote snapshot and baseline.
    const afterSave = await svc.saveSettings({ settings: { gitUrl: 'git@example.invalid:other/repo.git' } });
    assert.equal(afterSave.remote.loaded, false);
    assert.equal(fs.existsSync(profDir), false);
    assert.equal(afterSave.git.cloned, false);
  } finally {
    rmDir(base);
  }
});

test('target change removes stale target state and legacy state/last.json is cleaned on startup', async () => {
  const base = mkTemp('review2-state-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const stateDir = path.join(env.dshHome, 'dsh-config-sync', 'state');
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(path.join(stateDir, 'last.json'), '{}');
    const rows = [];
    const editor = makeConfigEditor(rows);
    const pm = makePluginManager([]);
    const svc = makeService(env, {
      pluginManager: () => pm, configEditor: () => editor,
      saveSettings: async () => {},
    });
    assert.equal(fs.existsSync(path.join(stateDir, 'last.json')), false);
    const oldTargetDir = svc.targetStateDir();
    fs.mkdirSync(oldTargetDir, { recursive: true });
    fs.writeFileSync(path.join(oldTargetDir, 'last.json'), '{"remoteHead":"old"}');
    const st = await svc.saveSettings({ settings: { gitUrl: 'git@example.invalid:other/repo.git' } });
    assert.equal(st.settings.gitUrl, 'git@example.invalid:other/repo.git');
    assert.equal(fs.existsSync(oldTargetDir), false);
    assert.equal(fs.existsSync(svc.targetStateDir()), true);
    // A cacheDir-only change keeps the same target id and its state directory.
    const sameTargetDir = svc.targetStateDir();
    fs.writeFileSync(path.join(sameTargetDir, 'marker'), 'keep');
    await svc.saveSettings({ settings: { cacheDir: path.join(base, 'cache') } });
    assert.equal(fs.existsSync(path.join(sameTargetDir, 'marker')), true);
  } finally {
    rmDir(base);
  }
});