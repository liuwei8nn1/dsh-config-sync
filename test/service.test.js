import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mkTemp, rmDir, initBareRemote, initProfileEnv, makePluginManager, makeConfigEditor,
  addConfigRow, makeService, bundle,
} from './helpers.js';
import { safeName } from '../lib/util.js';

const FAKE_URL = 'git@local.invalid:repo.git';

function enableGitRewrite(t, base, remoteDir) {
  const cfg = path.join(base, 'test-gitconfig');
  const target = remoteDir.replace(/\\/g, '/');
  fs.writeFileSync(cfg, `[url "${target}"]\n\tinsteadOf = ${FAKE_URL}\n`);
  const prev = process.env.GIT_CONFIG_GLOBAL;
  process.env.GIT_CONFIG_GLOBAL = cfg;
  t.after(() => {
    if (prev === undefined) delete process.env.GIT_CONFIG_GLOBAL;
    else process.env.GIT_CONFIG_GLOBAL = prev;
  });
  return FAKE_URL;
}

function setupEnv(baseName, { version = '1.0.0', config = { model: 'gpt', maxTokens: 100 }, dataText = 'v1\n' } = {}) {
  const env = initProfileEnv(path.join(baseName, 'env'));
  const rows = [];
  addConfigRow(rows, { id: 'alpha-row', moduleName: 'alpha', override: { ...config } });
  const editor = makeConfigEditor(rows);
  const pm = makePluginManager([bundle('alpha', version, { rows: [{ rowId: 'alpha-row' }] })], {
    installBundle: (spec, options) => {
      if (!options || !Array.isArray(options.approvedBuilds) || options.approvedBuilds.length === 0) {
        return { application: 'failed', pendingBuilds: ['esbuild'] };
      }
      return { application: 'applied', target: spec };
    },
  });
  fs.mkdirSync(path.join(env.dshHome, 'alpha'), { recursive: true });
  fs.writeFileSync(path.join(env.dshHome, 'alpha', 'notes.txt'), dataText);
  return { env, rows, editor, pm };
}

test('end-to-end service: refresh, upload preview/upload, second device edit, diff, applySelected, install pending approval', async (t) => {
  const base = mkTemp('svc-e2e-');
  try {
    const { url, remoteDir } = initBareRemote(base);
    const fakeUrl = enableGitRewrite(t, base, remoteDir);
    const A = setupEnv(path.join(base, 'A'));
    const B = setupEnv(path.join(base, 'B'), { config: { model: 'gpt-5', maxTokens: 200 }, dataText: 'v2 line\nv2 extra\n' });
    const A_svc = makeService(A.env, { gitUrl: fakeUrl, pluginManager: () => A.pm, configEditor: () => A.editor });

    // initial status: remote not loaded, local plugin present
    const st0 = await A_svc.status();
    assert.equal(st0.remote.loaded, false);
    assert.equal(st0.rows.length, 1);
    assert.equal(st0.rows[0].name, 'alpha');
    assert.equal(st0.rows[0].actions.remove, true);
    assert.equal(st0.settings.gitUrl, fakeUrl);

    // upload without refresh should fail at git (local path is accepted by lib; previewUpload syncs first)
    // refresh clones the empty snapshot
    const refreshed = await A_svc.refresh();
    assert.equal(refreshed.refresh.cloned, true);
    assert.match(refreshed.refresh.head, /^[0-9a-f]{40}$/);

    // preview upload (selected object) -> changes include alpha and its config/data
    const preview = await A_svc.previewUpload({
      selected: { alpha: { config: true, data: true } },
      passphrase: '',
    });
    assert.ok(preview.expectedHead);
    assert.deepEqual(preview.changes.pluginsAdded, ['alpha']);
    assert.deepEqual(preview.changes.configsAdded, ['alpha']);
    assert.ok(preview.changes.dataDetails.some((d) => d.plugin === 'alpha' && d.path === 'notes.txt' && d.change === 'added'));

    // upload with stale head rejects remote-changed
    await assert.rejects(A_svc.upload({ expectedHead: 'stale-head', selected: { alpha: { config: true, data: true } } }),
      (e) => e.code === 'remote-changed');

    // upload succeeds
    const up = await A_svc.upload({
      expectedHead: preview.expectedHead, expectedLocalStamp: preview.expectedLocalStamp,
      selected: { alpha: { config: true, data: true } },
    });
    assert.equal(up.noChanges, false);
    assert.equal(up.status.remote.loaded, true);
    const alphaRow = up.status.rows.find((r) => r.name === 'alpha');
    assert.equal(alphaRow.config.state, 'equal');
    assert.equal(alphaRow.data.state, 'equal');

    // second upload with same content is a no-op
    const preview2 = await A_svc.previewUpload({ selected: { alpha: { config: true, data: true } } });
    assert.equal(preview2.changes.configsChanged, 0);
    assert.equal(preview2.changes.dataDetails.length, 0);
    const up2 = await A_svc.upload({ expectedHead: preview2.expectedHead, expectedLocalStamp: preview2.expectedLocalStamp, selected: { alpha: { config: true, data: true } } });
    assert.equal(up2.noChanges, true);

    // Device B clones and uploads modified config + data
    const B_svc = makeService(B.env, { gitUrl: fakeUrl, pluginManager: () => B.pm, configEditor: () => B.editor });
    await B_svc.refresh();
    const Bpreview = await B_svc.previewUpload({ selected: { alpha: { config: true, data: true } } });
    assert.ok(Bpreview.changes.configDetails.some((d) => d.plugin === 'alpha' && d.change === 'changed'));
    assert.ok(Bpreview.changes.dataDetails.some((d) => d.plugin === 'alpha' && d.path === 'notes.txt' && d.change === 'changed'));
    const Bup = await B_svc.upload({ expectedHead: Bpreview.expectedHead, expectedLocalStamp: Bpreview.expectedLocalStamp, selected: { alpha: { config: true, data: true } } });
    assert.equal(Bup.noChanges, false);

    // A refreshes and sees remote changes
    const Aref = await A_svc.refresh();
    const changedRow = Aref.status.rows.find((r) => r.name === 'alpha');
    assert.equal(changedRow.config.state, 'remote-changed');
    assert.equal(changedRow.data.state, 'remote-changed');
    assert.equal(Aref.status.summary.configRemoteChanged, 1);
    assert.equal(Aref.status.summary.dataRemoteChanged, 1);

    // A diff shows config field change and text line diff
    const diff = await A_svc.diff({ plugin: 'alpha' });
    const cfgEntry = diff.diff.config.entries.find((e) => e.rowId === 'alpha-row');
    assert.ok(cfgEntry.diffs.some((d) => d.path === '/model' && d.local === 'gpt' && d.remote === 'gpt-5'));
    const dataFile = diff.diff.data.files.find((f) => f.path === 'notes.txt');
    assert.equal(dataFile.status, 'remote-changed');
    assert.equal(dataFile.canMerge, true);
    assert.equal(typeof dataFile.lineDiff, 'object');
    assert.equal(dataFile.lineDiff.some((l) => l.t === '-' && l.text === 'v1'), true);
    assert.equal(dataFile.lineDiff.some((l) => l.t === '+' && l.text === 'v2 line'), true);
    assert.equal(dataFile.textLocal, 'v1\n');

    // applySelected applies config + data, updates editor and local data file, clears states
    const applied = await A_svc.applySelected({
      items: [{ plugin: 'alpha', config: { selected: true }, data: { selected: true } }],
    });
    assert.equal(applied.results.length, 1);
    assert.equal(applied.results[0].config.status, 'applied');
    assert.equal(applied.results[0].data.status, 'applied');
    assert.deepEqual(A.rows[0].override, { model: 'gpt-5', maxTokens: 200 });
    assert.equal(fs.readFileSync(path.join(A.env.dshHome, 'alpha', 'notes.txt'), 'utf8'), 'v2 line\nv2 extra\n');
    const afterApply = applied.status.rows.find((r) => r.name === 'alpha');
    assert.equal(afterApply.config.state, 'equal');
    assert.equal(afterApply.data.state, 'equal');
    assert.ok(applied.results[0].data.backupDir);

    // Device B adds a new plugin gamma and uploads; A sees it remote-only
    B.pm.state.push(bundle('gamma', '0.2.0', { enabled: true }));
    await B_svc.refresh();
    const Bp2 = await B_svc.previewUpload({ selected: { alpha: { config: true, data: true }, gamma: { config: true, data: true } } });
    await B_svc.upload({ expectedHead: Bp2.expectedHead, expectedLocalStamp: Bp2.expectedLocalStamp, selected: { alpha: { config: true, data: true }, gamma: { config: true, data: true } } });
    await A_svc.refresh();
    const stGamma = await A_svc.status();
    const gammaRow = stGamma.rows.find((r) => r.name === 'gamma');
    assert.ok(gammaRow);
    assert.equal(gammaRow.local, null);
    assert.equal(gammaRow.actions.install, true);

    // install requires build approval: first call returns pending; baseline not written yet
    const pending = await A_svc.performAction({ action: 'install', plugin: 'gamma' });
    assert.equal(pending.pending, true);
    assert.deepEqual(pending.pendingBuilds, ['esbuild']);
    assert.equal(A.pm.calls.filter((c) => c.fn === 'installBundle').length, 1);
    // approve: handler adds gamma to pm state, baseline entry is recorded
    A.pm.state.push(bundle('gamma', '0.2.0', { enabled: true }));
    const installed = await A_svc.performAction({ action: 'install', plugin: 'gamma', approvedBuilds: ['esbuild'] });
    assert.equal(installed.pending, false);
    assert.equal(installed.ok, true);
    assert.deepEqual(A.pm.calls.filter((c) => c.fn === 'installBundle').at(-1).options.approvedBuilds, ['esbuild']);
    const rowAfterInstall = installed.status.rows.find((r) => r.name === 'gamma');
    assert.equal(rowAfterInstall.actions.install, false);
    assert.equal(rowAfterInstall.local.version, '0.2.0');

    // conflict guard: change both sides without a baseline match -> applySelected skips config
    A.rows[0].override = { model: 'local-edit', maxTokens: 200 };
    B.rows[0].override = { model: 'remote-edit-2', maxTokens: 200 };
    const Bp3 = await B_svc.previewUpload({ selected: { alpha: { config: true, data: true }, gamma: { config: true, data: true } } });
    await B_svc.upload({ expectedHead: Bp3.expectedHead, expectedLocalStamp: Bp3.expectedLocalStamp, selected: { alpha: { config: true, data: true }, gamma: { config: true, data: true } } });
    await A_svc.refresh();
    const conflictStatus = await A_svc.status();
    assert.equal(conflictStatus.rows.find((r) => r.name === 'alpha').config.state, 'conflict');
    const callsBefore = A.editor.calls.length;
    const skipped = await A_svc.applySelected({ items: [{ plugin: 'alpha', config: { selected: true } }] });
    assert.equal(skipped.results[0].config.status, 'skipped');
    assert.equal(skipped.results[0].config.reason, 'unresolved-conflict');
    assert.equal(A.editor.calls.length, callsBefore);
  } finally {
    rmDir(base);
  }
});

test('upload with explicit selection: choices list, cached preview, unselected aspects preserved in remote', async (t) => {
  const base = mkTemp('svc-upload-pick-');
  try {
    const { remoteDir } = initBareRemote(base);
    const fakeUrl = enableGitRewrite(t, base, remoteDir);
    const A = setupEnv(path.join(base, 'A'));
    const svc = makeService(A.env, { gitUrl: fakeUrl, pluginManager: () => A.pm, configEditor: () => A.editor });
    const full = await svc.previewUpload({ selected: { alpha: { config: true, data: true } } });
    assert.ok(Array.isArray(full.choices));
    const alphaChoice = full.choices.find((c) => c.name === 'alpha');
    assert.ok(alphaChoice);
    assert.equal(alphaChoice.configEntries, 1);
    assert.equal(alphaChoice.dataFiles, 1);
    const up1 = await svc.upload({ expectedHead: full.expectedHead, expectedLocalStamp: full.expectedLocalStamp, selected: { alpha: { config: true, data: true } } });

    // Nothing selected: cached preview (no git fetch) shows no changes once remote matches local.
    const empty = await svc.previewUpload({ selected: {}, cached: true, expectedHead: up1.head });
    assert.equal(empty.expectedHead, up1.head);
    assert.equal(empty.changes.hasChanges, false);

    // Change both local config and data; selecting only config uploads config and preserves remote data.
    A.rows[0].override = { model: 'changed' };
    fs.writeFileSync(path.join(A.env.dshHome, 'alpha', 'notes.txt'), 'v2\n');
    const cfgOnly = await svc.previewUpload({
      selected: { alpha: { config: true } }, cached: true, expectedHead: up1.head,
    });
    assert.equal(cfgOnly.changes.configsChanged, 1);
    assert.equal(cfgOnly.changes.dataFilesChanged, 0);
    assert.equal(cfgOnly.changes.dataFilesAdded, 0);
    await svc.upload({ expectedHead: cfgOnly.expectedHead, expectedLocalStamp: cfgOnly.expectedLocalStamp, selected: { alpha: { config: true } } });

    const st = await svc.status();
    const row = st.rows.find((r) => r.name === 'alpha');
    assert.equal(row.config.state, 'equal');
    assert.equal(row.data.state, 'local-changed');
  } finally {
    rmDir(base);
  }
});

test('uploading only a selected aspect keeps the previous baseline for unselected aspects', async (t) => {
  const base = mkTemp('svc-baseline-aspect-');
  try {
    const { remoteDir } = initBareRemote(base);
    const fakeUrl = enableGitRewrite(t, base, remoteDir);
    const A = setupEnv(path.join(base, 'A'), { config: { model: 'v1' }, dataText: 'd1\n' });
    const B = setupEnv(path.join(base, 'B'), { config: { model: 'v1' }, dataText: 'd1\n' });
    const A_svc = makeService(A.env, { gitUrl: fakeUrl, pluginManager: () => A.pm, configEditor: () => A.editor });
    const B_svc = makeService(B.env, { gitUrl: fakeUrl, pluginManager: () => B.pm, configEditor: () => B.editor });

    const p0 = await A_svc.previewUpload({ selected: { alpha: { config: true, data: true } } });
    await A_svc.upload({ expectedHead: p0.expectedHead, expectedLocalStamp: p0.expectedLocalStamp, selected: { alpha: { config: true, data: true } } });
    await B_svc.refresh();
    // Establish B's baseline with a no-op upload of the matching snapshot.
    const pB0 = await B_svc.previewUpload({ selected: { alpha: { config: true, data: true } } });
    await B_svc.upload({ expectedHead: pB0.expectedHead, expectedLocalStamp: pB0.expectedLocalStamp, selected: { alpha: { config: true, data: true } } });

    // A changes config only and uploads config only.
    A.rows[0].override = { model: 'v2' };
    const pA = await A_svc.previewUpload({ selected: { alpha: { config: true } } });
    assert.equal(pA.changes.configsChanged, 1);
    await A_svc.upload({ expectedHead: pA.expectedHead, expectedLocalStamp: pA.expectedLocalStamp, selected: { alpha: { config: true } } });

    // B sees the remote config update, then uploads data only (config not selected).
    await B_svc.refresh();
    let rowB = (await B_svc.status()).rows.find((r) => r.name === 'alpha');
    assert.equal(rowB.config.state, 'remote-changed');

    fs.writeFileSync(path.join(B.env.dshHome, 'alpha', 'notes.txt'), 'd2\n');
    const pB = await B_svc.previewUpload({ selected: { alpha: { data: true } } });
    assert.equal(pB.changes.dataFilesChanged, 1);
    const upB = await B_svc.upload({ expectedHead: pB.expectedHead, expectedLocalStamp: pB.expectedLocalStamp, selected: { alpha: { data: true } } });
    rowB = upB.status.rows.find((r) => r.name === 'alpha');
    assert.equal(rowB.data.state, 'equal');
    // The unselected config aspect must keep its old baseline, so it is still a remote update (not local-changed).
    assert.equal(rowB.config.state, 'remote-changed');
  } finally {
    rmDir(base);
  }
});

test('service diff and secret upload/passphrase handling with encrypted configs and data', async (t) => {
  const base = mkTemp('svc-secret-');
  try {
    const { remoteDir } = initBareRemote(base);
    const fakeUrl = enableGitRewrite(t, base, remoteDir);
    const env = initProfileEnv(path.join(base, 'secret-env'));
    const rows = [];
    addConfigRow(rows, { id: 'secret-row', moduleName: 'vault', override: { apiKey: 'local-secret', model: 'm1' } });
    const editor = makeConfigEditor(rows);
    const pm = makePluginManager([bundle('vault', '1.0.0', { rows: [{ rowId: 'secret-row' }] })]);
    fs.mkdirSync(path.join(env.dshHome, 'vault'), { recursive: true });
    fs.writeFileSync(path.join(env.dshHome, 'vault', '.env'), 'API_KEY=secret-value\n');
    fs.writeFileSync(path.join(env.dshHome, 'vault', 'public.txt'), 'hello\n');
    const saved = [];
    const service = makeService(env, {
      gitUrl: fakeUrl, pluginManager: () => pm, configEditor: () => editor,
      settings: { syncSecrets: true },
      saveSettings: async (s) => { saved.push(s); },
    });
    await service.refresh();

    // no passphrase: preview reports needsPassphrase and warnings, secret values are never in public files
    const p0 = await service.previewUpload({ selected: { vault: { config: true, data: true } } });
    assert.equal(p0.needsPassphrase, true);
    assert.equal(p0.changes.localSecretsOmitted, 1);
    assert.ok(p0.warnings.some((w) => w.includes('密钥文件')));
    assert.ok(p0.warnings.some((w) => w.includes('密钥字段')));
    // upload without passphrase: succeeds but omits local secret values
    const u0 = await service.upload({ expectedHead: p0.expectedHead, expectedLocalStamp: p0.expectedLocalStamp, selected: { vault: { config: true, data: true } } });
    assert.equal(u0.status.remote.loaded, true);
    assert.equal(u0.status.rows.find((r) => r.name === 'vault').config.state, 'equal');
    rows[0].override.apiKey = 'edited-after-marker-only';
    assert.equal((await service.status()).rows.find((r) => r.name === 'vault').config.state, 'local-changed');
    rows[0].override.apiKey = 'local-secret';
    const profileDir = path.join(service.workdir(), 'dsh-sync', 'profiles', 'desktop');
    const cfgPath = path.join(profileDir, 'configs', `${safeName('vault')}.json`);
    const cfgText = fs.readFileSync(cfgPath, 'utf8');
    assert.equal(cfgText.includes('local-secret'), false);
    assert.equal(cfgText.includes('$dshSyncSecret'), true);
    const secretsEnvPath = path.join(profileDir, 'data', safeName('vault'), 'secrets.enc.json');
    assert.equal(fs.existsSync(secretsEnvPath), false);
    const dataDir = path.join(profileDir, 'data', safeName('vault'));
    assert.equal(fs.existsSync(path.join(dataDir, 'files', 'public.txt')), true);
    assert.equal(fs.existsSync(path.join(dataDir, 'files', '.env')), false);

    // upload with passphrase encrypts config + data secrets into envelopes
    const p1 = await service.previewUpload({ selected: { vault: { config: true, data: true } }, passphrase: 'pw123' });
    assert.equal(p1.needsPassphrase, false);
    assert.equal(p1.changes.encryptedLocalSecrets, 2);
    const u1 = await service.upload({ expectedHead: p1.expectedHead, expectedLocalStamp: p1.expectedLocalStamp, selected: { vault: { config: true, data: true } }, passphrase: 'pw123' });
    assert.equal(u1.noChanges, false);
    assert.equal(fs.existsSync(secretsEnvPath), true);
    assert.equal(fs.readFileSync(secretsEnvPath, 'utf8').includes('secret-value'), false);
    assert.equal(fs.readFileSync(cfgPath, 'utf8').includes('local-secret'), false);
    // remote status: data needs-passphrase (locked) until passphrase supplied
    const st = await service.status();
    const row = st.rows.find((r) => r.name === 'vault');
    assert.equal(row.data.state, 'needs-passphrase');

    // diff with wrong passphrase degrades gracefully to ciphertext comparison (never fails the whole diff)
    const wrongDiff = await service.diff({ plugin: 'vault', passphrase: 'wrong' });
    assert.equal(wrongDiff.diff.data.passphraseError, 'bad-passphrase');
    assert.equal(wrongDiff.diff.config.secretsCompare.state, 'bad-passphrase');
    assert.ok(wrongDiff.diff.data.remoteSecretsFingerprint);
    assert.equal(wrongDiff.diff.data.secretsFingerprintMatchesBase, true);
    assert.equal(wrongDiff.diff.config.secretsCompare.fingerprintMatchesBase, true);
    assert.equal(JSON.stringify(wrongDiff).includes('secret-value'), false);
    const goodDiff = await service.diff({ plugin: 'vault', passphrase: 'pw123' });
    const envFile = goodDiff.diff.data.files.find((f) => f.path === '.env');
    assert.equal(envFile.status, 'equal');
    assert.equal(envFile.secret, true);
    assert.equal(goodDiff.diff.data.passphraseError, null);
    assert.equal(goodDiff.diff.config.secretsCompare.state, 'equal');
    assert.equal(JSON.stringify(goodDiff).includes('secret-value'), false);
    // config secret-only change: decrypted plaintext comparison flags the masked secret field
    rows[0].override = { apiKey: 'changed-secret', model: 'm1' };
    const secretOnly = await service.diff({ plugin: 'vault', passphrase: 'pw123' });
    assert.equal(secretOnly.diff.config.secretsCompare.state, 'different');
    assert.ok(secretOnly.diff.config.secretsCompare.paths.includes('secret-row/apiKey'));
    const secEntry = secretOnly.diff.config.entries.find((e) => e.rowId === 'secret-row');
    assert.ok(secEntry && secEntry.hasSecretDiff);
    const secField = secEntry.diffs.find((d) => d.secret);
    assert.ok(secField && secField.path === '/apiKey');
    assert.equal(secField.local.$dshSyncSecret, true);
    assert.equal(secField.remote.$dshSyncSecret, true);
    const secretOnlyText = JSON.stringify(secretOnly);
    // Local UI diff exposes plaintext secrets for display/editing only (Git/upload stay masked).
    assert.equal(secEntry.secretValues.local.apiKey, 'changed-secret');
    assert.equal(secEntry.secretValues.remote.apiKey, 'local-secret');
    assert.equal(secretOnlyText.includes('changed-secret'), true);
    assert.equal(secretOnlyText.includes('local-secret'), true);
    const lockedSecret = await service.diff({ plugin: 'vault' });
    assert.equal(lockedSecret.diff.config.secretsCompare.state, 'needs-passphrase');
    const lockedEntry = lockedSecret.diff.config.entries.find((e) => e.rowId === 'secret-row');
    if (lockedEntry) {
      assert.equal(lockedEntry.secretValues.remote, null);
      assert.equal(lockedEntry.secretValues.local.apiKey, 'changed-secret');
    }
    assert.equal(JSON.stringify(lockedSecret.diff.data).includes('secret-value'), false);

    // saveSettings validates, persists via callback and never stores passphrase
    const st2 = await service.saveSettings({ settings: { branch: 'release/1', syncSecrets: true, passphrase: 'nope', unknown: 1 } });
    assert.equal(saved.length, 1);
    assert.equal(saved[0].branch, 'release/1');
    assert.equal(saved[0].syncSecrets, true);
    assert.equal('passphrase' in saved[0], false);
    assert.equal(st2.settings.branch, 'release/1');
    await assert.rejects(service.saveSettings({ settings: { gitUrl: 'https://bad' } }), (e) => e.code === 'invalid-settings');
    await assert.rejects(service.saveSettings({}), (e) => e.code === 'invalid-request');
  } finally {
    rmDir(base);
  }
});

test('service actions: upgrade rejects non-newer, set-enabled follows remote, remove keeps data dir', async (t) => {
  const base = mkTemp('svc-actions-');
  try {
    const { remoteDir } = initBareRemote(base);
    const fakeUrl = enableGitRewrite(t, base, remoteDir);
    const env = initProfileEnv(path.join(base, 'env'));
    const rows = [];
    addConfigRow(rows, { id: 'r', moduleName: 'p', override: {} });
    const editor = makeConfigEditor(rows);
    const pm = makePluginManager([bundle('p', '1.0.0', { enabled: false, removable: true, update: 'registry' })]);
    fs.mkdirSync(path.join(env.dshHome, 'p'), { recursive: true });
    fs.writeFileSync(path.join(env.dshHome, 'p', 'data.txt'), 'keep me');
    const service = makeService(env, { gitUrl: fakeUrl, pluginManager: () => pm, configEditor: () => editor });
    await service.refresh();
    // remote has p@2.0.0 enabled true
    pm.state[0] = bundle('p', '2.0.0', { enabled: true, update: 'registry' });
    const preview = await service.previewUpload({ selected: { p: { config: true, data: true } } });
    await service.upload({ expectedHead: preview.expectedHead, expectedLocalStamp: preview.expectedLocalStamp, selected: { p: { config: true, data: true } } });
    pm.state[0] = bundle('p', '1.0.0', { enabled: false, removable: true, update: 'registry' });
    await service.refresh();
    const st = await service.status();
    assert.equal(st.rows[0].versionCompare, 'remote-newer');
    assert.equal(st.rows[0].enabledMismatch, true);
    assert.equal(st.rows[0].dataDir.exists, true);
    assert.equal(st.rows[0].dataDir.path, path.join(env.dshHome, 'p'));
    // set-enabled
    const enabled = await service.performAction({ action: 'set-enabled', plugin: 'p' });
    assert.equal(enabled.ok, true);
    assert.equal(pm.calls.at(-1).enabled, true);
    // upgrade remote-newer works
    const upgraded = await service.performAction({ action: 'upgrade', plugin: 'p' });
    assert.equal(upgraded.ok, true);
    assert.equal(pm.calls.at(-1).fn, 'updateBundle');
    // remove local-only: make remote not have p by uploading only an empty plugin list? Simpler: direct remove requires local plugin and remote absent? Service remove only checks local removable; fine
    const removed = await service.performAction({ action: 'remove', plugin: 'p' });
    assert.equal(removed.ok, true);
    assert.equal(fs.readFileSync(path.join(env.dshHome, 'p', 'data.txt'), 'utf8'), 'keep me');
    // Explicit deleteData removes the local data directory after uninstall succeeds.
    const removedWithData = await service.performAction({ action: 'remove', plugin: 'p', deleteData: true });
    assert.equal(removedWithData.ok, true);
    assert.equal(removedWithData.dataCleanup.removed, true);
    assert.equal(fs.existsSync(path.join(env.dshHome, 'p')), false);
  } finally {
    rmDir(base);
  }
});

test('remove with deleteData keeps the data directory when uninstall fails', async (t) => {
  const base = mkTemp('svc-remove-fail-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const pm = makePluginManager([bundle('p', '1.0.0', { removable: true })], {
      removeBundle: () => ({ ok: false, application: 'failed', error: { message: 'pnpm failed' } }),
    });
    fs.mkdirSync(path.join(env.dshHome, 'p'), { recursive: true });
    fs.writeFileSync(path.join(env.dshHome, 'p', 'data.txt'), 'keep');
    const service = makeService(env, { pluginManager: () => pm, configEditor: () => makeConfigEditor([]) });
    await assert.rejects(
      service.performAction({ action: 'remove', plugin: 'p', deleteData: true }),
      (e) => e.code === 'remove-failed',
    );
    assert.equal(fs.readFileSync(path.join(env.dshHome, 'p', 'data.txt'), 'utf8'), 'keep');
  } finally {
    rmDir(base);
  }
});