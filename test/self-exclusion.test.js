import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mkTemp, rmDir, initProfileEnv, makePluginManager, makeConfigEditor, addConfigRow, makeService, bundle } from './helpers.js';
import { SELF_PACKAGE, SELF_DATA_DIR } from '../lib/constants.js';
import { listLocalPlugins } from '../lib/snapshot.js';
import { buildUploadPlan } from '../lib/service.js';

test('listLocalPlugins excludes this plugin whether installed from registry, Git or a local path', async () => {
  const base = mkTemp('self-list-');
  try {
    const profileDir = path.join(base, 'profile');
    fs.mkdirSync(profileDir, { recursive: true });
    for (const source of [undefined, 'github:user/repo#main', 'link:../dsh-config-sync', 'file:../dsh-config-sync']) {
      const name = source ? 'other-plugin' : SELF_PACKAGE;
      const bundles = [
        bundle(SELF_PACKAGE, '0.1.0', source ? { source } : {}),
        { ...bundle(SELF_DATA_DIR, '0.1.0') },
        ...(source ? [bundle(name, '1.0.0', { source, installed: true })] : []),
      ];
      if (source) {
        fs.writeFileSync(path.join(profileDir, 'package.json'), JSON.stringify({
          dependencies: { [SELF_PACKAGE]: source, [name]: source },
        }));
      }
      const out = await listLocalPlugins({ pluginManager: makePluginManager(bundles), profileDir });
      assert.equal(out.plugins.some((p) => p.name === SELF_PACKAGE || p.name === SELF_DATA_DIR), false);
      assert.equal(out.localOnlyPlugins.some((p) => p.name === SELF_PACKAGE || p.name === SELF_DATA_DIR), false);
      if (source) {
        assert.equal(out.plugins.some((p) => p.name === 'other-plugin') || out.localOnlyPlugins.some((p) => p.name === 'other-plugin'), true);
      }
    }
  } finally {
    rmDir(base);
  }
});

test('buildUploadPlan and uploadChoicesFrom never include this plugin config/data even in a hand-crafted snapshot', () => {
  const local = {
    profile: 'desktop', capturedAt: 't', device: { id: 'd', name: 'n' }, dshVersion: null,
    plugins: [
      { name: SELF_PACKAGE, version: '0.1.0', spec: '@liuwei8nn1/dsh-config-sync@0.1.0', sourceKind: 'registry', enabled: true },
      { name: 'normal-plugin', version: '1.0.0', spec: 'normal-plugin@1.0.0', sourceKind: 'registry', enabled: true },
    ],
    configs: {
      [SELF_PACKAGE]: { entries: { selfRow: { rowId: 'selfRow', moduleName: SELF_PACKAGE, effective: { passphrase: 'leak' }, secretPaths: [] } } },
      'normal-plugin': { entries: { row1: { rowId: 'row1', moduleName: 'normal-plugin', effective: { a: 1 }, secretPaths: [] } } },
    },
    data: {
      [SELF_PACKAGE]: { files: { 'state/passphrase.json': { size: 10, kind: 'text', content: Buffer.from('leak!!') } }, secretFiles: {}, counts: { files: 1, secretFiles: 0, totalBytes: 6 } },
      'normal-plugin': { files: { 'a.txt': { size: 3, kind: 'text', content: Buffer.from('abc') } }, secretFiles: {}, counts: { files: 1, secretFiles: 0, totalBytes: 3 } },
    },
    settings: {},
  };
  const remote = { exists: false, plugins: [], configs: {}, data: {}, settings: {} };
  const built = buildUploadPlan({
    local, remote,
    selected: {
      [SELF_PACKAGE]: { config: true, data: true },
      'normal-plugin': { config: true, data: true },
    },
    settings: {},
  });
  assert.deepEqual(built.plan.pluginsFile.plugins.map((p) => p.name), ['normal-plugin']);
  assert.equal(built.plan.configs[SELF_PACKAGE], undefined);
  assert.equal(built.plan.data[SELF_PACKAGE], undefined);
  assert.equal(built.plan.configs['normal-plugin'].entries.row1.effective.a, 1);
  assert.ok(built.plan.data['normal-plugin']);
  assert.equal(JSON.stringify(built.changes).includes(SELF_PACKAGE), false);

  const env = initProfileEnv(path.join(mkTemp('self-svc-'), 'env'));
  try {
    const svc = makeService(env, { pluginManager: () => makePluginManager([]), configEditor: () => makeConfigEditor([]) });
    const choices = svc.uploadChoicesFrom(local, remote);
    assert.deepEqual(choices.map((c) => c.key), ['normal-plugin']);
  } finally {
    rmDir(path.dirname(env.dshHome));
  }
});

test('service actions/apply reject this plugin config and data writes', async () => {
  const base = mkTemp('self-guard-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const rows = [];
    addConfigRow(rows, { id: 'self-cfg', moduleName: SELF_PACKAGE, override: { gitUrl: 'ssh://example' } });
    const svc = makeService(env, {
      pluginManager: () => makePluginManager([bundle(SELF_PACKAGE, '0.1.0')]),
      configEditor: () => makeConfigEditor(rows),
    });

    const applyRes = await svc.applySelected({
      items: [{ plugin: SELF_PACKAGE, config: { selected: true }, data: { selected: true } }],
    });
    assert.equal(applyRes.results.length, 1);
    assert.equal(applyRes.results[0].error.code, 'plugin-excluded');

    await assert.rejects(
      () => svc.performAction({ action: 'apply-config', plugin: SELF_PACKAGE, decision: 'remote' }),
      (e) => e.code === 'plugin-excluded',
    );
    await assert.rejects(
      () => svc.performAction({ action: 'resolve-config', plugin: SELF_PACKAGE, decision: 'local' }),
      (e) => e.code === 'plugin-excluded',
    );
    await assert.rejects(
      () => svc.performAction({ action: 'apply-data', plugin: SELF_PACKAGE }),
      (e) => e.code === 'plugin-excluded',
    );
  } finally {
    rmDir(base);
  }
});