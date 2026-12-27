import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mkTemp, rmDir, git, initProfileEnv, initBareRemote, makeService, makePluginManager,
  makeConfigEditor, addConfigRow, bundle,
} from './helpers.js';
import { buildUploadPlan } from '../lib/service.js';
import { writeProfileTree, readRemoteDataBlob } from '../lib/store.js';
import { ACP_SOURCE_ID } from '../lib/settings.js';
import { commitAndPush } from '../lib/git.js';
import { mergeFieldChoices, mergeKey } from '../src/client/helpers.js';

const both = { p: { config: true, data: true } };
const items = [{ plugin: 'p', config: { selected: true }, data: { selected: true } }];

function workspace(t) {
  const tmp = mkTemp('sync-regression-');
  t.after(() => rmDir(tmp));
  return tmp;
}

function device(root, url, installed = true, profile = 'desktop') {
  const env = initProfileEnv(root, profile);
  const rows = [];
  const editor = makeConfigEditor(rows);
  const manager = makePluginManager(installed ? [bundle('p', '1.0.0')] : []);
  const svc = makeService(env, {
    gitUrl: url, pluginManager: () => manager, configEditor: () => editor, settings: { syncSecrets: true },
  });
  // Only the temporary local bare repo is used, without the host's SSH URL validation.
  if (url) svc.currentSettings = () => ({ ...svc.settings });
  const row = (override, id = 'r1', moduleName = 'p') => addConfigRow(rows, { id, moduleName, override });
  const file = path.join(env.dshHome, 'p', 'prefs.txt');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return { env, svc, manager, row, file };
}

async function send(svc, selected, passphrase = '') {
  const { expectedHead, expectedLocalStamp } = await svc.previewUpload({ selected, passphrase });
  return svc.upload({ selected, passphrase, expectedHead, expectedLocalStamp });
}

test('an absent plugin can leave and rejoin the list without losing unselected content', async (t) => {
  const tmp = workspace(t);
  const { url } = initBareRemote(tmp);
  const a = device(tmp, url);
  const row = a.row({ n: 1 });
  fs.writeFileSync(a.file, 'original');
  await send(a.svc, both);
  const b = device(path.join(tmp, 'b'), url, false);
  const theme = b.row({ mode: 'dark' }, 'ui-theme', '@deepseek-ai/dsh-client-ui-theme');
  const onlySettings = { 'source:builtin': { config: true } };
  const first = await send(b.svc, onlySettings);
  assert.deepEqual(first.changes.pluginsRemoved, ['p']);
  assert.deepEqual(first.changes.configsRemoved, []);
  const retained = b.svc.readRemote();
  assert.deepEqual(retained.plugins, []);
  assert.equal(retained.configs.p.entries.r1.effective.n, 1);
  assert.equal(readRemoteDataBlob(retained.data.p, 'prefs.txt').toString(), 'original');
  b.manager.state.push(bundle('p', '1.0.0'));
  theme.override.mode = 'light';
  await send(b.svc, onlySettings);
  const { status } = await a.svc.refresh();
  assert.equal(status.rows[0].config.state, 'equal');
  assert.equal(status.rows[0].data.state, 'equal');
  await a.svc.applySelected({ items });
  assert.deepEqual(row.override, { n: 1 });
  assert.equal(fs.readFileSync(a.file, 'utf8'), 'original');

  // B explicitly uploads empty config/data. The deletion survives an unrelated upload.
  await send(b.svc, both);
  theme.override.mode = 'blue';
  await send(b.svc, onlySettings);
  await a.svc.refresh();
  const deleted = a.svc.readRemote().deletions;
  assert.deepEqual(deleted.configs.p, ['r1']);
  assert.deepEqual(deleted.data.p, ['prefs.txt']);
  await a.svc.applySelected({ items });
  assert.deepEqual(row.override, {});
  assert.equal(fs.existsSync(a.file), false);
});

test('legacy missing rows and files require a choice, including independent settings', async (t) => {
  const { svc, file, row } = device(workspace(t));
  const config = row({ n: 1 });
  const theme = row({ mode: 'dark' }, 'ui-theme', '@deepseek-ai/dsh-client-ui-theme');
  fs.writeFileSync(file, 'keep');
  const local = await svc.captureLocal();
  const { plan } = buildUploadPlan({ local, remote: {} });
  svc.saveProfileBase({ profiles: {} }, {
    plugins: { p: { config: plan.configs.p.entries, data: { 'prefs.txt': local.data.p.files['prefs.txt'].sha256 } } },
    settings: { builtin: { config: plan.settings.builtin.entries } },
  });
  writeProfileTree(svc.remoteProfileDir(), { pluginsFile: plan.pluginsFile });
  const status = await svc.status();
  assert.equal(status.rows[0].config.state, 'conflict');
  assert.equal(status.rows[0].data.state, 'conflict');
  assert.equal(status.sources.find((s) => s.id === 'builtin').config.state, 'conflict');
  await svc.applySelected({ items: [...items, { source: 'builtin', config: { selected: true } }] });
  assert.deepEqual(config.override, { n: 1 });
  assert.deepEqual(theme.override, { mode: 'dark' });
  assert.equal(fs.readFileSync(file, 'utf8'), 'keep');
  await svc.performAction({ action: 'resolve-config', plugin: 'p', decision: 'remote' });
  assert.deepEqual(config.override, {});
});

test('preview binds selected secrets, files, plugin list and upload options, ignoring unchecked changes', async (t) => {
  const tmp = workspace(t);
  const { url } = initBareRemote(tmp);
  const { svc, row, manager, file } = device(tmp, url);
  const config = row({ n: 1, apiKey: 'preview-only' });
  fs.writeFileSync(file, 'initial');
  const request = { selected: both, passphrase: 'demo' };
  const preview = await svc.previewUpload(request);
  const upload = { ...request, expectedHead: preview.expectedHead, expectedLocalStamp: preview.expectedLocalStamp };
  assert.ok(upload.expectedLocalStamp);
  await assert.rejects(svc.previewUpload({ cached: true, expectedHead: 'different' }), { code: 'remote-changed' });
  assert.ok(!JSON.stringify(preview).includes('preview-only'));
  const stale = (body) => assert.rejects(svc.upload(body), { code: 'preview-stale' });
  await stale({ ...upload, expectedLocalStamp: undefined });
  await stale({ ...upload, selected: {} });
  await stale({ ...upload, passphrase: 'other' });
  const original = config.override;
  config.override = {};
  await stale(upload);
  config.override = original;
  config.override.apiKey = 'changed';
  await stale(upload);
  config.override.apiKey = 'preview-only';
  fs.writeFileSync(file, 'altered');
  await stale(upload);
  fs.writeFileSync(file, 'initial');
  manager.state.push(bundle('q', '1.0.0'));
  await stale(upload);
  manager.state.pop();
  assert.equal(git(['rev-parse', 'main'], url).trim(), preview.expectedHead);
  assert.equal((await svc.status()).git.error, null);
  await assert.rejects(svc.upload({ ...upload, expectedHead: 'old' }), { code: 'remote-changed' });
  assert.equal((await svc.status()).git.error, null);
  row({ mode: 'light' }, 'ui-theme', '@deepseek-ai/dsh-client-ui-theme');
  await svc.upload(upload);
});

test('failed push and interrupted writes stay unreadable across restart until refresh', async (t) => {
  const tmp = workspace(t);
  const { url } = initBareRemote(tmp);
  const { svc, row } = device(tmp, url);
  const cfg = row({ n: 1 });
  const first = await send(svc, both);
  cfg.override.n = 2;
  const wd = svc.workdir();
  const unrelated = path.join(wd, 'unrelated.txt');
  fs.writeFileSync(unrelated, 'keep');
  git(['remote', 'set-url', '--push', 'origin', path.join(tmp, 'missing.git')], wd);
  await assert.rejects(send(svc, both));
  assert.equal(git(['rev-parse', 'main'], url).trim(), first.head);
  const restarted = device(tmp, url).svc;
  const failed = await restarted.status();
  assert.equal(failed.remote.loaded, false);
  assert.ok(failed.git.error);
  await assert.rejects(restarted.applySelected({ items }), { code: 'remote-not-loaded' });
  await assert.rejects(restarted.previewUpload({ cached: true }), { code: 'remote-not-loaded' });
  await restarted.refresh();
  assert.equal(restarted.readRemote().configs.p.entries.r1.effective.n, 1);
  const leftover = path.join(svc.remoteProfileDir(), 'partial.txt');
  await assert.rejects(commitAndPush({ workdir: wd, remoteUrl: url, branch: 'main', profile: svc.profile,
    subdir: svc.settings.subdir, expectedHead: first.head, message: 'partial', applyChanges() {
      fs.writeFileSync(leftover, 'partial');
      throw new Error('interrupted');
    } }), /interrupted/);
  assert.equal(svc.readRemote().exists, false);
  await svc.refresh();
  assert.equal(fs.existsSync(leftover), false);
  assert.equal(fs.readFileSync(unrelated, 'utf8'), 'keep');
  assert.equal(svc.readRemote().configs.p.entries.r1.effective.n, 1);
});

test('refresh recovers an unreadable upload marker and never follows a profile junction', async (t) => {
  const tmp = workspace(t);
  const { url } = initBareRemote(tmp);
  const { svc, row } = device(tmp, url);
  row({ n: 1 });
  await send(svc, both);
  const marker = path.join(svc.workdir(), '.git', 'dsh-pending-upload.json');
  const profile = svc.remoteProfileDir();
  const partial = path.join(profile, 'partial.txt');
  fs.writeFileSync(partial, 'unpublished');
  fs.writeFileSync(marker, '{');
  assert.equal(svc.readRemote().exists, false);
  await svc.refresh();
  assert.equal(fs.existsSync(partial), false);
  assert.equal(svc.readRemote().configs.p.entries.r1.effective.n, 1);

  const outside = path.join(tmp, 'outside');
  fs.renameSync(profile, outside);
  fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
  fs.symlinkSync(outside, profile, 'junction');
  fs.writeFileSync(marker, JSON.stringify({ subdir: svc.settings.subdir, profileName: svc.profile }));
  await svc.refresh();
  assert.equal(fs.lstatSync(profile).isSymbolicLink(), false);
  assert.equal(fs.existsSync(marker), false);
  assert.equal(fs.readFileSync(path.join(outside, 'keep.txt'), 'utf8'), 'keep');
  assert.equal(svc.readRemote().configs.p.entries.r1.effective.n, 1);
});

test('profiles, branches and subdirectories have independent checkouts and refresh state', async (t) => {
  const tmp = workspace(t);
  const a = device(tmp).svc;
  const b = device(tmp, undefined, true, 'laptop').svc;
  a.recordLast({ remoteHead: 'first' });
  const paths = new Set([a.workdir(), b.workdir()]);
  assert.equal((await b.status()).git.remoteHead, null);
  b.settings.branch = 'dev';
  paths.add(b.workdir());
  b.recordLast({ remoteHead: 'second' });
  b.settings.subdir = 'other';
  paths.add(b.workdir());
  assert.equal(paths.size, 4);
  assert.equal((await b.status()).git.remoteHead, null);
  assert.equal((await a.status()).git.remoteHead, 'first');
});

test('secret-only edits invalidate diffs and block unrelated remote overwrites for all config sources', async (t) => {
  const tmp = workspace(t);
  const { url } = initBareRemote(tmp);
  const { svc, row, env } = device(tmp, url);
  const plugin = row({ model: 'original', apiKey: 'remote-value' });
  const builtin = row({ model: 'original', apiKey: 'remote-value' }, 'agent-default-model', '@deepseek-ai/dsh-agent-default-model');
  const storage = path.join(env.dshHome, 'storages', 'acp_settings.json');
  fs.mkdirSync(path.dirname(storage));
  const writeStorage = (apiKey) => fs.writeFileSync(storage, JSON.stringify({
    unit: { name: 'acp_settings', version: 1 }, tables: { settings: { overrides: { apiKey, model: 'original' } } },
  }));
  writeStorage('remote-value');
  const passphrase = 'test-only';
  const targets = [{ plugin: 'p' }, { source: 'builtin' }, { source: ACP_SOURCE_ID }];
  const selected = { ...both, 'source:builtin': { config: true }, ['source:' + ACP_SOURCE_ID]: { config: true } };
  await send(svc, selected, passphrase);
  const stale = [];
  for (const target of targets) {
    const { diff } = await svc.diff({ ...target, passphrase });
    assert.equal(diff.config.state, 'equal');
    stale.push({ ...target, action: 'resolve-config', decision: 'remote', passphrase, expectedStamp: diff.stamp });
  }
  plugin.override.apiKey = builtin.override.apiKey = 'local-value';
  writeStorage('local-value');
  for (const action of stale) {
    await assert.rejects(svc.performAction(action), { code: 'diff-stale' });
    await assert.rejects(svc.performAction({ ...action, action: 'apply-config', expectedStamp: undefined }), { code: 'local-changed' });
    const { diff } = await svc.diff(action);
    assert.equal(diff.config.state, 'local-changed');
    assert.equal(diff.config.secretsCompare.state, 'different');
    assert.doesNotMatch(JSON.stringify(diff), /local-value|remote-value/);
  }
  const { plan } = buildUploadPlan({ local: await svc.captureLocal(), remote: svc.readRemote(), selected: {} });
  for (const cfg of [plan.configs.p, plan.settings.builtin, plan.settings[ACP_SOURCE_ID]]) {
    Object.values(cfg.entries)[0].effective.model = 'updated';
  }
  writeProfileTree(svc.remoteProfileDir(), plan);
  const result = await svc.applySelected({ items: targets.map((target) => ({ ...target, config: { selected: true } })), passphrase });
  for (const entry of result.results) assert.equal(entry.config.reason, 'unresolved-conflict');
  assert.equal(plugin.override.apiKey, 'local-value');
  assert.equal(builtin.override.apiKey, 'local-value');
  assert.match(fs.readFileSync(storage, 'utf8'), /local-value/);
  const ids = ['r1', 'agent-default-model', 'settings.overrides'];
  for (const [i, target] of targets.entries()) {
    const action = { ...target, action: 'resolve-config', decision: 'merge', passphrase };
    const entries = (await svc.diff(action)).diff.config.entries;
    const key = mergeKey(ids[i], '/apiKey');
    await svc.performAction({ ...action, fieldChoices: mergeFieldChoices(entries, { [key]: 'local' }) });
    const after = (await svc.diff(action)).diff.config;
    assert.equal(after.state, 'local-changed');
    const remoteChoices = mergeFieldChoices(after.entries, { [key]: 'remote' });
    assert.deepEqual(remoteChoices, mergeFieldChoices(after.entries, {}));
    assert.equal(remoteChoices[ids[i]]['/apiKey'], 'remote');
    await svc.performAction({ ...action, fieldChoices: remoteChoices });
    assert.equal((await svc.diff({ ...target, passphrase })).diff.config.state, 'equal');
  }
  assert.equal(plugin.override.apiKey, 'remote-value');
  assert.equal(builtin.override.apiKey, 'remote-value');
  assert.match(fs.readFileSync(storage, 'utf8'), /remote-value/);
  assert.doesNotMatch(JSON.stringify(svc.readBaselineState()), /local-value|remote-value|test-only/);
  assert.doesNotMatch(JSON.stringify(svc.readRemote()), /secretTag|configSecretsTag|local-value|remote-value/);

  // Pre-upgrade baseline contains only the public marker and ciphertext fingerprint.
  const legacy = svc.readBaselineState();
  const base = svc.profileBaseOf(legacy);
  delete base.plugins.p.configSecretsTag;
  delete base.settings.builtin.configSecretsTag;
  svc.saveProfileBase(legacy, base);
  plugin.override.apiKey = builtin.override.apiKey = 'local-only';
  for (const target of targets.slice(0, 2)) {
    assert.equal((await svc.diff({ ...target, passphrase })).diff.config.state, 'conflict');
    await svc.performAction({ ...target, action: 'resolve-config', decision: 'local' });
    assert.equal((await svc.diff({ ...target, passphrase })).diff.config.state, 'local-changed');
  }
});

test('new branch supports repeated empty previews and retry after a rejected first push', async (t) => {
  const tmp = workspace(t);
  const { url } = initBareRemote(tmp);
  const { svc, row } = device(tmp, url);
  svc.settings.branch = 'new-profile';
  row({ n: 1 });
  const preview = await svc.previewUpload({ selected: both });
  assert.equal(preview.expectedHead, null);
  git(['remote', 'set-url', '--push', 'origin', path.join(tmp, 'missing.git')], svc.workdir());
  await assert.rejects(send(svc, both));
  assert.equal(svc.readRemote().exists, false);
  git(['remote', 'set-url', '--push', 'origin', url], svc.workdir());
  const retry = await send(svc, both);
  assert.equal(git(['rev-parse', 'new-profile'], url).trim(), retry.head);
  assert.equal(svc.readRemote().configs.p.entries.r1.effective.n, 1);
});
