import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  mkTemp, rmDir, initProfileEnv, makeConfigEditor, makeService, addConfigRow,
} from './helpers.js';
import {
  BUILTIN_SOURCE_ID, ACP_SOURCE_ID, applyBuiltinSettings,
} from '../lib/settings.js';
import { buildUploadPlan } from '../lib/service.js';
import { publicEntries } from '../lib/compare.js';
import { applyConfig } from '../lib/actions.js';
import { setAtPointer } from '../lib/diff.js';
import { sanitizeConfig, decryptEnvelope, configAad } from '../lib/secrets.js';
import { captureLocalConfigs, capturePluginDataDir } from '../lib/snapshot.js';
import { DATA_LIMITS } from '../lib/constants.js';

test('local config read failure surfaces an error and oversized data marks capture incomplete', async () => {
  await assert.rejects(
    () => captureLocalConfigs({
      configEditor: { configuration: async () => { throw new Error('editor down'); } },
      plugins: [{ name: 'p' }],
    }),
    (e) => e.code === 'local-capture-failed' && /editor down/.test(e.message),
  );
  const base = mkTemp('review-incomplete-');
  try {
    fs.writeFileSync(path.join(base, 'huge.bin'), Buffer.alloc(DATA_LIMITS.maxFileBytes + 1, 1));
    const out = await capturePluginDataDir(base);
    assert.equal(out.incomplete, true);
    assert.ok(out.skipped.some((s) => s.reason === 'file-too-large'));
  } finally {
    rmDir(base);
  }
});

test('setAtPointer builds object items inside arrays for nested secret pointers', () => {
  const out = {};
  setAtPointer(out, '/providers/0/apiKey', 'secret');
  assert.deepEqual(out, { providers: [{ apiKey: 'secret' }] });
});

test('applyBuiltinSettings keeps local secret when remote has only a marker without an envelope', async () => {
  const rows = [];
  addConfigRow(rows, {
    id: 'agent-default-model',
    moduleName: '@deepseek-ai/dsh-agent-default-model',
    override: { model: 'remote', apiKey: 'local-secret-123' },
  });
  const editor = makeConfigEditor(rows);
  const localCfg = {
    entries: {
      'agent-default-model': {
        rowId: 'agent-default-model',
        moduleName: '@deepseek-ai/dsh-agent-default-model',
        effective: { model: 'local', apiKey: { $dshSyncSecret: true } },
        secretPaths: ['/apiKey'],
        rawEffective: { model: 'local', apiKey: 'local-secret-123' },
      },
    },
  };
  const remoteCfg = {
    entries: {
      'agent-default-model': {
        rowId: 'agent-default-model',
        moduleName: '@deepseek-ai/dsh-agent-default-model',
        effective: { model: 'remote', apiKey: { $dshSyncSecret: true } },
        secretPaths: ['/apiKey'],
      },
    },
  };
  const res = await applyBuiltinSettings({
    configEditor: editor,
    localSnapshot: { settings: { [BUILTIN_SOURCE_ID]: localCfg } },
    remoteSnapshot: { settings: { [BUILTIN_SOURCE_ID]: remoteCfg } },
    baselineProfile: { plugins: {}, settings: { [BUILTIN_SOURCE_ID]: { config: publicEntries(localCfg) } } },
    mode: 'remote',
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { model: 'remote', apiKey: 'local-secret-123' });
});

test('buildUploadPlan preserves remote config/data/settings when local capture is incomplete or unsupported', () => {
  const plugin = { name: 'p', version: '1.0.0', spec: 'registry:p', sourceKind: 'registry', enabled: true };
  const remoteCfg = {
    schemaVersion: 1,
    plugin: 'p',
    pluginVersion: '1.0.0',
    capturedAt: 't',
    entries: { r1: { rowId: 'r1', moduleName: 'p', effective: { a: 1 }, secretPaths: [] } },
    secrets: null,
  };
  const remoteData = {
    manifest: { schemaVersion: 1, plugin: 'p', pluginVersion: '1.0.0', capturedAt: 't', files: [] },
    filesByPath: {},
    dir: '.',
    secretsEnvelope: null,
  };
  const remoteSetting = {
    schemaVersion: 1,
    source: ACP_SOURCE_ID,
    kind: 'storage',
    labelKey: 'settingsSourceAcpLabel',
    requiresRestart: true,
    capturedAt: 't',
    entries: {
      'settings.overrides': {
        rowId: 'settings.overrides',
        moduleName: '@miorin/dsh-acp-agents',
        effective: { profiles: { claude: { enabled: false } } },
        secretPaths: [],
      },
    },
    secrets: null,
  };
  const local = {
    profile: 'desktop',
    capturedAt: 't',
    device: { id: 'd', name: 'n' },
    plugins: [plugin],
    configs: {
      p: {
        entries: {
          r1: { rowId: 'r1', moduleName: 'p', effective: null, secretPaths: [], unsyncableReason: '含不可序列化配置' },
        },
      },
    },
    data: { p: { present: true, incomplete: true, files: {}, secretFiles: {}, skipped: [{ path: 'big.bin', reason: 'file-too-large' }] } },
    settings: {
      [ACP_SOURCE_ID]: {
        entries: {
          'settings.overrides': {
            rowId: 'settings.overrides',
            moduleName: '@miorin/dsh-acp-agents',
            effective: null,
            secretPaths: [],
            unsyncableReason: 'acp_settings.json 不是合法 JSON',
          },
        },
      },
    },
  };
  const remote = {
    exists: true,
    profile: 'desktop',
    plugins: [plugin],
    configs: { p: remoteCfg },
    data: { p: remoteData },
    settings: { [ACP_SOURCE_ID]: remoteSetting },
  };
  const built = buildUploadPlan({
    local,
    remote,
    selected: { p: { config: true, data: true }, [`source:${ACP_SOURCE_ID}`]: { config: true } },
  });
  assert.equal(built.skippedAspects.configs.p, true);
  assert.equal(built.skippedAspects.data.p, true);
  assert.equal(built.skippedAspects.settings[ACP_SOURCE_ID], true);
  assert.deepEqual(publicEntries(built.plan.configs.p), publicEntries(remoteCfg));
  assert.ok(built.plan.data.p);
  assert.deepEqual(publicEntries(built.plan.settings[ACP_SOURCE_ID]), publicEntries(remoteSetting));
  assert.match(built.warnings.join('\n'), /跳过该插件配置上传/);
  assert.match(built.warnings.join('\n'), /跳过该插件数据上传/);
  assert.match(built.warnings.join('\n'), /跳过该设置项上传/);
});

test('buildUploadPlan encrypts nested array secret paths without failing', () => {
  const raw = { providers: [{ name: 'Demo', apiKey: 'example-secret-123' }] };
  const san = sanitizeConfig(raw);
  assert.deepEqual(san.secretPaths, ['/providers/0/apiKey']);
  const local = {
    profile: 'desktop',
    capturedAt: 't',
    device: { id: 'd', name: 'n' },
    plugins: [{ name: 'p', version: '1.0.0', spec: 'registry:p', sourceKind: 'registry', enabled: true }],
    configs: {
      p: {
        entries: {
          r1: { rowId: 'r1', moduleName: 'p', effective: san.effective, secretPaths: san.secretPaths, rawEffective: raw },
        },
      },
    },
    data: {},
    settings: {},
  };
  const remote = { exists: true, plugins: [], configs: {}, data: {}, settings: {} };
  const built = buildUploadPlan({
    local,
    remote,
    selected: { p: { config: true } },
    passphrase: 'pw',
    settings: { syncSecrets: true },
  });
  assert.ok(built.plan.configs.p.secrets);
  const payload = decryptEnvelope(built.plan.configs.p.secrets, 'pw', configAad('p'));
  assert.deepEqual(payload.r1, { providers: [{ apiKey: 'example-secret-123' }] });
});

test('applyConfig clears local-only rows when remote partially deletes config rows', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'r1', moduleName: 'mod', override: { a: 1 } });
  addConfigRow(rows, { id: 'r2', moduleName: 'mod', override: { b: 1 }, inherited: { defB: true } });
  const editor = makeConfigEditor(rows);
  const pluginRec = { name: 'p', version: '1.0.0', spec: 'p@1.0.0', sourceKind: 'registry', enabled: true };
  const local = {
    plugins: [pluginRec],
    configs: {
      p: {
        entries: {
          r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 1 }, secretPaths: [], rawEffective: { a: 1 } },
          r2: { rowId: 'r2', moduleName: 'mod', effective: { b: 1 }, secretPaths: [], rawEffective: { b: 1 } },
        },
      },
    },
    data: {},
  };
  const remote = {
    plugins: [pluginRec],
    configs: {
      p: {
        entries: {
          r1: { rowId: 'r1', moduleName: 'mod', effective: { a: 2 }, secretPaths: [] },
        },
      },
    },
    data: {},
  };
  const baseProfile = { plugins: { p: { config: publicEntries(local.configs.p) } } };
  const res = await applyConfig({
    configEditor: editor,
    local,
    remote,
    baseProfile,
    plugin: 'p',
    mode: 'remote',
    allowLocalOverwrite: true,
  });
  assert.equal(res.ok, true);
  assert.deepEqual(res.clearedEntries, ['r2']);
  assert.deepEqual(rows[0].override, { a: 2 });
  assert.deepEqual(rows[1].override, { defB: true });
  assert.deepEqual(baseProfile.plugins.p.config, publicEntries(remote.configs.p));
});

test('service rejects apply operations before a remote snapshot is loaded; selections persist outside the mutex', async () => {
  const base = mkTemp('review-guards-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const rows = [];
    addConfigRow(rows, { id: 'r1', moduleName: 'p', override: { a: 1 } });
    const svc = makeService(env, {
      pluginManager: () => ({ listBundles: () => [], installBundle: async () => ({ application: 'applied' }) }),
      configEditor: () => makeConfigEditor(rows),
    });
    await assert.rejects(
      () => svc.applySelected({ items: [{ plugin: 'p', config: { selected: true } }] }),
      (e) => e.code === 'remote-not-loaded' && e.status === 409,
    );
    await assert.rejects(
      () => svc.performAction({ action: 'apply-config', plugin: 'p', decision: 'remote' }),
      (e) => e.code === 'remote-not-loaded' && e.status === 409,
    );
    const saved = await svc.mutex.run(async () => svc.saveSelections({
      scope: 'apply', selections: { p: { config: true } },
    }));
    assert.deepEqual(saved, { scope: 'apply', selections: { p: { config: true } } });
  } finally {
    rmDir(base);
  }
});