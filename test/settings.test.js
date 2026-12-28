import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mkTemp, rmDir, initProfileEnv, makePluginManager, makeConfigEditor, addConfigRow, makeService,
} from './helpers.js';
import {
  BUILTIN_SOURCE_ID, ACP_SOURCE_ID, captureBuiltinSettings, captureLocalSettings,
  compareSettingSources, applyBuiltinSettings, applyAcpStorageSettings, getSettingSourceDef,
} from '../lib/settings.js';
import { buildUploadPlan } from '../lib/service.js';
import { publicEntries } from '../lib/compare.js';
import { encryptEnvelope, decryptEnvelope, settingsAad } from '../lib/secrets.js';

function writeAcp(dshHome, payload) {
  const dir = path.join(dshHome, 'storages');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'acp_settings.json'), `${JSON.stringify(payload, null, 2)}\n`);
  return path.join(dir, 'acp_settings.json');
}

test('captureBuiltinSettings keeps official overrides, excludes account/onboarding rows, sanitizes secrets', async () => {
  const rows = [];
  addConfigRow(rows, {
    id: 'agent-default-model',
    moduleName: '@deepseek-ai/dsh-agent-default-model',
    override: { model: 'gpt-5', apiKey: 'sk-1234567890abcdef' },
  });
  addConfigRow(rows, { id: 'ui-theme', moduleName: '@deepseek-ai/dsh-client-ui-theme', override: { mode: 'dark' } });
  addConfigRow(rows, { id: 'ui-settings-account', moduleName: '@deepseek-ai/dsh-client-ui-settings-account', override: { email: 'a@b.c' } });
  addConfigRow(rows, { id: 'ui-settings-general', moduleName: '@deepseek-ai/dsh-client-ui-settings-general', override: { welcomeNoticeVersion: '3' } });
  addConfigRow(rows, { id: 'alpha-row', moduleName: 'alpha', override: { a: 1 } });
  addConfigRow(rows, { id: 'ui-chat', moduleName: '@deepseek-ai/dsh-client-ui-chat', override: {} });
  const out = await captureBuiltinSettings({ configEditor: makeConfigEditor(rows) });
  assert.deepEqual(Object.keys(out.entries), ['agent-default-model', 'ui-theme']);
  const e = out.entries['agent-default-model'];
  assert.equal(e.effective.model, 'gpt-5');
  assert.deepEqual(e.effective.apiKey, { $dshSyncSecret: true });
  assert.deepEqual(e.secretPaths, ['/apiKey']);
  assert.equal(e.rawEffective.apiKey, 'sk-1234567890abcdef');
  assert.equal(out.entries['ui-theme'].effective.mode, 'dark');
});

test('captureLocalSettings sanitizes ACP storage overrides while preserving env structure', async () => {
  const base = mkTemp('settings-acp-cap-');
  try {
    const dshHome = path.join(base, 'dsh-home');
    writeAcp(dshHome, {
      unit: { name: 'acp_settings', version: 1 },
      global: { keep: true },
      tables: {
        settings: {
          overrides: {
            profiles: { claude: { enabled: false } },
            customProfiles: { codex: { label: 'Codex', env: { OPENAI_API_KEY: 'sk-local-1234567890', FOO: 'bar' }, headers: { Authorization: 'Bearer abcdefghijklmnop' } } },
          },
        },
      },
    });
    const out = await captureLocalSettings({ configEditor: null, dshHome });
    const src = out[ACP_SOURCE_ID];
    assert.equal(src.storage.exists, true);
    assert.equal(typeof src.storage.fileHash, 'string');
    const entry = src.entries['settings.overrides'];
    assert.equal(entry.moduleName, '@miorin/dsh-acp-agents');
    assert.deepEqual(entry.effective.customProfiles.codex.env, {
      OPENAI_API_KEY: { $dshSyncSecret: true },
      FOO: { $dshSyncSecret: true },
    });
    assert.deepEqual(entry.effective.customProfiles.codex.headers, {
      Authorization: { $dshSyncSecret: true },
    });
    assert.equal(entry.rawEffective.customProfiles.codex.env.OPENAI_API_KEY, 'sk-local-1234567890');
  } finally {
    rmDir(base);
  }
});

test('captureLocalSettings returns async and storage parse errors are marked unsyncable', async () => {
  const base = mkTemp('settings-acp-bad-');
  try {
    const dshHome = path.join(base, 'dsh-home');
    fs.mkdirSync(path.join(dshHome, 'storages'), { recursive: true });
    fs.writeFileSync(path.join(dshHome, 'storages', 'acp_settings.json'), '{bad json');
    const out = await captureLocalSettings({ configEditor: makeConfigEditor([]), dshHome });
    const entry = out[ACP_SOURCE_ID].entries['settings.overrides'];
    assert.match(entry.unsyncableReason, /JSON/);
  } finally {
    rmDir(base);
  }
});

test('buildUploadPlan uploads selected setting sources, preserves unselected remote settings and encrypts secrets', async () => {
  const base = mkTemp('settings-plan-');
  try {
    const dshHome = path.join(base, 'dsh-home');
    writeAcp(dshHome, {
      unit: { name: 'acp_settings', version: 1 },
      tables: { settings: { overrides: { profiles: { claude: { enabled: false } } } } },
    });
    const rows = [];
    addConfigRow(rows, { id: 'ui-theme', moduleName: '@deepseek-ai/dsh-client-ui-theme', override: { mode: 'dark', apiKey: 'sk-plan-1234567890' } });
    const localSettings = await captureLocalSettings({ configEditor: makeConfigEditor(rows), dshHome });
    const local = {
      profile: 'desktop', capturedAt: 't', device: { id: 'd', name: 'n' }, plugins: [],
      configs: {}, data: {}, settings: localSettings,
    };
    const remote = {
      exists: true, profile: 'desktop', plugins: [], configs: {}, data: {},
      settings: {
        [ACP_SOURCE_ID]: {
          schemaVersion: 1, source: ACP_SOURCE_ID, kind: 'storage', labelKey: 'settingsSourceAcpLabel', requiresRestart: true,
          capturedAt: 'r', entries: {
            'settings.overrides': { rowId: 'settings.overrides', moduleName: '@miorin/dsh-acp-agents', effective: { profiles: { codex: { enabled: true } } }, secretPaths: [] },
          },
          secrets: null,
        },
      },
    };
    const built = buildUploadPlan({
      local, remote,
      selected: { [`source:${BUILTIN_SOURCE_ID}`]: { config: true } },
      passphrase: 'pw',
      settings: { syncSecrets: true },
    });
    assert.ok(built.plan.settings[BUILTIN_SOURCE_ID]);
    assert.equal(built.plan.settings[BUILTIN_SOURCE_ID].labelKey, 'settingsBuiltinTitle');
    assert.deepEqual(built.changes.settingsAdded, [BUILTIN_SOURCE_ID]);
    // Unselected ACP source: remote setting is preserved verbatim.
    assert.deepEqual(built.plan.settings[ACP_SOURCE_ID].entries['settings.overrides'].effective, { profiles: { codex: { enabled: true } } });
    // Secrets are encrypted with the settings AAD.
    const env = built.plan.settings[BUILTIN_SOURCE_ID].secrets;
    assert.ok(env);
    const plain = decryptEnvelope(env, 'pw', settingsAad(BUILTIN_SOURCE_ID));
    assert.equal(plain['ui-theme'].apiKey, 'sk-plan-1234567890');
    assert.equal(typeof built.settingSecretEnvHashes[BUILTIN_SOURCE_ID], 'string');

    // Nothing selected -> no builtin upload; existing remote ACP stays preserved.
    const none = buildUploadPlan({ local, remote, selected: {}, settings: { syncSecrets: true }, passphrase: 'pw' });
    assert.equal(none.plan.settings[BUILTIN_SOURCE_ID], undefined);
    assert.ok(none.plan.settings[ACP_SOURCE_ID]);
  } finally {
    rmDir(base);
  }
});

test('applyBuiltinSettings writes remote overrides, merges local fields, and clears local overrides when remote is absent', async () => {
  const rows = [];
  addConfigRow(rows, { id: 'agent-default-model', moduleName: '@deepseek-ai/dsh-agent-default-model', override: { model: 'local', temperature: 0.5 } });
  const editor = makeConfigEditor(rows);
  const localCfg = {
    entries: {
      'agent-default-model': {
        rowId: 'agent-default-model', moduleName: '@deepseek-ai/dsh-agent-default-model',
        effective: { model: 'local', temperature: 0.5 }, secretPaths: [], rawEffective: { model: 'local', temperature: 0.5 },
      },
    },
  };
  const remoteCfg = {
    entries: {
      'agent-default-model': {
        rowId: 'agent-default-model', moduleName: '@deepseek-ai/dsh-agent-default-model',
        effective: { model: 'remote', temperature: 0.2 }, secretPaths: [],
      },
    },
  };
  const localSnapshot = { settings: { [BUILTIN_SOURCE_ID]: localCfg } };
  const remoteSnapshot = { settings: { [BUILTIN_SOURCE_ID]: remoteCfg } };
  const baseProfile = { plugins: {}, settings: { [BUILTIN_SOURCE_ID]: { config: publicEntries(localCfg) } } };
  const res = await applyBuiltinSettings({
    configEditor: editor, localSnapshot, remoteSnapshot, baselineProfile: baseProfile, mode: 'remote',
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { model: 'remote', temperature: 0.2 });
  assert.deepEqual(baseProfile.settings[BUILTIN_SOURCE_ID].config, publicEntries(remoteCfg));

  // Merge with local /model keeps local model and takes remote temperature.
  rows[0].override = { model: 'local', temperature: 0.5 };
  baseProfile.settings[BUILTIN_SOURCE_ID].config['agent-default-model'].effective = { model: 'base', temperature: 0.5 };
  const merged = await applyBuiltinSettings({
    configEditor: editor, localSnapshot, remoteSnapshot, baselineProfile: baseProfile, mode: 'merge',
    allowLocalOverwrite: true, fieldChoices: { 'agent-default-model': { '/model': 'local' } },
  });
  assert.equal(merged.ok, true);
  assert.deepEqual(rows[0].override, { model: 'local', temperature: 0.2 });

  // Remote has no builtin settings: applying remote clears the local override.
  const current = localCfg.entries['agent-default-model'];
  current.effective = current.rawEffective = structuredClone(rows[0].override);
  const cleared = await applyBuiltinSettings({
    configEditor: editor, localSnapshot, remoteSnapshot: { settings: {} }, baselineProfile: baseProfile,
    mode: 'remote', allowLocalOverwrite: true,
  });
  assert.equal(cleared.ok, true);
  assert.deepEqual(rows[0].override, {});
  assert.equal(baseProfile.settings[BUILTIN_SOURCE_ID].config, null);
});

test('applyAcpStorageSettings writes overrides with backup, skeleton preservation, hash guard and merge', async () => {
  const base = mkTemp('settings-acp-apply-');
  try {
    const dshHome = path.join(base, 'dsh-home');
    const ownDataDir = path.join(dshHome, 'dsh-config-sync');
    const original = {
      unit: { name: 'acp_settings', version: 1 },
      global: { keep: 'yes' },
      tables: { settings: { other: 1 }, unknown: { x: 1 } },
    };
    const filePath = writeAcp(dshHome, original);
    writeAcp(dshHome, {
      ...original,
      tables: {
        ...original.tables,
        settings: {
          ...original.tables.settings,
          overrides: { customProfiles: { codex: { label: 'Local', env: { OPENAI_API_KEY: 'sk-local-1234567890' } } } },
        },
      },
    });
    const originalText = fs.readFileSync(filePath, 'utf8');
    const localSnapshot = { settings: await captureLocalSettings({ configEditor: null, dshHome }) };
    const remoteEntry = {
      rowId: 'settings.overrides', moduleName: '@miorin/dsh-acp-agents',
      effective: {
        profiles: { claude: { enabled: false } },
        customProfiles: { codex: { label: 'Remote', env: { OPENAI_API_KEY: { $dshSyncSecret: true } } } },
      },
      secretPaths: ['/customProfiles/codex/env/OPENAI_API_KEY'],
    };
    const envelope = encryptEnvelope(
      { 'settings.overrides': { customProfiles: { codex: { env: { OPENAI_API_KEY: 'sk-remote-secret' } } } } },
      'pw',
      settingsAad(ACP_SOURCE_ID),
    );
    const remoteSnapshot = {
      settings: {
        [ACP_SOURCE_ID]: {
          schemaVersion: 1, source: ACP_SOURCE_ID, kind: 'storage', labelKey: 'settingsSourceAcpLabel', requiresRestart: true,
          entries: { 'settings.overrides': remoteEntry }, secrets: envelope,
        },
      },
    };
    const baselineProfile = { plugins: {}, settings: { [ACP_SOURCE_ID]: { config: publicEntries(localSnapshot.settings[ACP_SOURCE_ID]) } } };
    const res = applyAcpStorageSettings({
      sourceId: ACP_SOURCE_ID, dshHome, ownDataDir, localSnapshot, remoteSnapshot, baselineProfile,
      mode: 'remote', passphrase: 'pw', now: () => Date.UTC(2026, 0, 2, 3, 4, 5),
    });
    assert.equal(res.ok, true);
    assert.equal(res.requiresRestart, true);
    assert.equal(res.restartRequired, true);
    assert.ok(res.backupDir);
    assert.equal(fs.readFileSync(path.join(res.backupDir, 'acp_settings.json'), 'utf8'), originalText);
    assert.match(res.warnings.join(), /重启/);

    const written = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    assert.deepEqual(written.unit, original.unit);
    assert.deepEqual(written.global, original.global);
    assert.deepEqual(written.tables.unknown, original.tables.unknown);
    assert.equal(written.tables.settings.other, 1);
    assert.deepEqual(written.tables.settings.overrides.profiles, { claude: { enabled: false } });
    assert.equal(written.tables.settings.overrides.customProfiles.codex.label, 'Remote');
    assert.equal(written.tables.settings.overrides.customProfiles.codex.env.OPENAI_API_KEY, 'sk-remote-secret');
    assert.deepEqual(baselineProfile.settings[ACP_SOURCE_ID].config, publicEntries(remoteSnapshot.settings[ACP_SOURCE_ID]));

    // Hash guard: the same stale snapshot cannot be applied twice after the file changed.
    assert.throws(() => applyAcpStorageSettings({
      sourceId: ACP_SOURCE_ID, dshHome, ownDataDir, localSnapshot, remoteSnapshot,
      baselineProfile: { plugins: {}, settings: { [ACP_SOURCE_ID]: { config: publicEntries(remoteSnapshot.settings[ACP_SOURCE_ID]) } } },
      mode: 'remote', passphrase: 'pw',
    }), (e) => e.code === 'local-changed' && /acp_settings\.json/.test(e.message));

    // Merge: local label wins while the remote encrypted env value is restored.
    const mergedLocalFile = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    mergedLocalFile.tables.settings.overrides = { customProfiles: { codex: { label: 'Local2' } } };
    fs.writeFileSync(filePath, `${JSON.stringify(mergedLocalFile, null, 2)}\n`);
    const localSnapshot2 = { settings: await captureLocalSettings({ configEditor: null, dshHome }) };
    const baseline2 = { plugins: {}, settings: { [ACP_SOURCE_ID]: { config: {
      'settings.overrides': { ...remoteEntry, effective: { customProfiles: { codex: { label: 'Base' } } } },
    } } } };
    const merged = applyAcpStorageSettings({
      sourceId: ACP_SOURCE_ID, dshHome, ownDataDir, localSnapshot: localSnapshot2, remoteSnapshot, baselineProfile: baseline2,
      mode: 'merge', allowLocalOverwrite: true, fieldChoices: { 'settings.overrides': { '/customProfiles/codex/label': 'local' } },
      passphrase: 'pw', now: () => Date.UTC(2026, 0, 2, 3, 4, 6),
    });
    assert.equal(merged.ok, true);
    const mergedWritten = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    assert.equal(mergedWritten.tables.settings.overrides.customProfiles.codex.label, 'Local2');
    assert.equal(mergedWritten.tables.settings.overrides.customProfiles.codex.env.OPENAI_API_KEY, 'sk-remote-secret');
  } finally {
    rmDir(base);
  }
});

test('service status and diff expose builtin and ACP setting sources with labels and restart marker', async () => {
  const base = mkTemp('settings-svc-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    writeAcp(env.dshHome, {
      unit: { name: 'acp_settings', version: 1 },
      tables: { settings: { overrides: { profiles: { claude: { enabled: false } } } } },
    });
    const rows = [];
    addConfigRow(rows, { id: 'ui-theme', moduleName: '@deepseek-ai/dsh-client-ui-theme', override: { mode: 'dark' } });
    const editor = makeConfigEditor(rows);
    const pm = makePluginManager([]);
    const svc = makeService(env, { pluginManager: () => pm, configEditor: () => editor });
    const st = await svc.status();
    assert.equal(st.sources.length, 2);
    const builtin = st.sources.find((s) => s.id === BUILTIN_SOURCE_ID);
    assert.equal(builtin.labelKey, 'settingsBuiltinTitle');
    assert.equal(builtin.config.state, 'conflict');
    const acp = st.sources.find((s) => s.id === ACP_SOURCE_ID);
    assert.equal(acp.labelKey, 'settingsSourceAcpLabel');
    assert.equal(acp.requiresRestart, true);
    assert.equal(acp.config.state, 'conflict');
    assert.equal(getSettingSourceDef(ACP_SOURCE_ID).rowId, 'settings.overrides');

    const bdiff = await svc.diff({ source: BUILTIN_SOURCE_ID });
    assert.equal(bdiff.source, BUILTIN_SOURCE_ID);
    assert.equal(bdiff.diff.list.source, true);
    assert.equal(bdiff.diff.list.labelKey, 'settingsBuiltinTitle');
    assert.equal(bdiff.diff.data, null);
    assert.equal(bdiff.diff.config.sourceKind, 'builtin');
    assert.equal(bdiff.diff.config.entries[0].rowId, 'ui-theme');

    const adiff = await svc.diff({ source: ACP_SOURCE_ID });
    assert.equal(adiff.diff.list.requiresRestart, true);
    assert.equal(adiff.diff.config.requiresRestart, true);
    assert.equal(adiff.diff.config.entries[0].rowId, 'settings.overrides');
    assert.equal(adiff.diff.config.entries[0].localEffective.profiles.claude.enabled, false);

    // compareSettingSources is pure and labels conflicts/known baseline correctly.
    const compared = compareSettingSources({
      local: { settings: await captureLocalSettings({ configEditor: editor, dshHome: env.dshHome }) },
      remote: { settings: {} },
      baselineProfile: { plugins: {}, settings: { [BUILTIN_SOURCE_ID]: { config: null }, [ACP_SOURCE_ID]: { config: null } } },
    });
    assert.equal(compared.find((s) => s.id === BUILTIN_SOURCE_ID).config.state, 'local-changed');
  } finally {
    rmDir(base);
  }
});