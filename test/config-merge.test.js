import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import { mergeConfigEntry } from '../lib/config-merge.js';
import { diffConfigs, publicEntries } from '../lib/compare.js';
import { sanitizeConfig, encryptEnvelope, configAad } from '../lib/secrets.js';
import { applyConfig } from '../lib/actions.js';
import { yamlRows } from '../src/client/config-yaml.js';
import { addConfigRow, makeConfigEditor } from './helpers.js';

function cfg(effective) {
  return effective === undefined ? null : { entries: { r: { rowId: 'r', moduleName: 'p', effective } } };
}

function diff(local, remote, base, extra = {}) {
  return diffConfigs({
    localConfig: cfg(local), remoteConfig: cfg(remote), baseConfig: base ? publicEntries(cfg(base)) : null,
    baselineKnown: base !== undefined, ...extra,
  }).entries[0];
}

function yamlColumn(root, column) {
  return yamlRows(root).flatMap(row => row.cells[column] || []).map(line => line.text).join('\n');
}

test('merge aligns nested YAML, preserves null and deletes absent values without touching inputs', () => {
  const base = { group: { a: 1, gone: true, z: 2 }, old: true };
  const local = { group: { a: 3, z: 2 }, old: true, text: 'line 1\nline 2', empty: {} };
  const remote = { group: { a: 1, gone: true, z: null }, list: [1, 'false'], 'x: y': 'null' };
  const entry = diff(local, remote, base);
  const { root, conflicts } = mergeConfigEntry(entry);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(root.result, {
    group: { a: 3, z: null }, text: 'line 1\nline 2', empty: {}, list: [1, 'false'], 'x: y': 'null',
  });
  for (const column of ['local', 'result', 'remote']) {
    assert.deepEqual(parse(yamlColumn(root, column)), root[column]);
  }
  assert.deepEqual(entry.localEffective, local);
  assert.deepEqual(entry.remoteEffective, remote);
  assert.equal(yamlRows(root).find(r => r.node.path === '/group/z').cells.result[0].text, '  z: null');
});

test('without baseline every difference requires a choice, including additions and removals', () => {
  const entry = diff({ 'a/b~': 1, left: null, same: false }, { 'a/b~': 2, right: 0, same: false });
  const { root, conflicts } = mergeConfigEntry(entry);
  assert.deepEqual(conflicts.map(c => c.path), ['/a~1b~0', '/left', '/right']);
  assert.deepEqual(root.result, { same: false });
  const choices = { '/a~1b~0': 'remote', '/left': 'local', '/right': 'local' };
  assert.deepEqual(mergeConfigEntry(entry, choices).root.result, { 'a/b~': 2, left: null, same: false });
  const knownEmpty = diff({ a: 1 }, { b: 2 }, null);
  assert.equal(knownEmpty.basePresent, false);
  assert.deepEqual(mergeConfigEntry(knownEmpty).root.result, { a: 1, b: 2 });
});

test('arrays, type changes, delete vs edit and entire missing modules are atomic', () => {
  const entry = diff({ list: [1], obj: { a: 1 }, old: 1 }, { list: [2], obj: { b: 2 }, removed: { a: 2 } },
    { list: [], obj: 0, old: 1, removed: { a: 1 } });
  assert.deepEqual(mergeConfigEntry(entry).conflicts.map(c => c.path), ['/list', '/obj', '/removed']);
  const { root } = mergeConfigEntry(entry, { '/list': 'remote', '/obj': 'local', '/removed': 'local' });
  assert.deepEqual(root.result, { list: [2], obj: { a: 1 } });
  assert.equal(mergeConfigEntry(diff(undefined, { a: 1 })).conflicts[0].path, '');
  assert.deepEqual(mergeConfigEntry(diff(undefined, { a: 1 }, null)).root.result, { a: 1 });
  assert.equal(mergeConfigEntry(diff({ a: 1 }, undefined, { a: 1 })).root.side, 'remote');
  assert.equal(mergeConfigEntry(diff({ a: 1 }, undefined, { a: 1 }, { deleted: new Set() })).root.conflict, true);
});

test('masked changes inside an array conflict as a unit and never expose secret values', () => {
  const value = { list: [{ apiKey: { $dshSyncSecret: true } }] };
  const entry = diff(value, value, { list: [{ apiKey: 'baseline-private' }] }, {
    localSecrets: { r: { list: [{ apiKey: 'local-private' }] } },
    remoteSecrets: { r: { list: [{ apiKey: 'remote-private' }] } },
  });
  assert.doesNotMatch(JSON.stringify(entry), /private/);
  assert.deepEqual(mergeConfigEntry(entry).conflicts.map(c => c.path), ['/list']);
  const { root } = mergeConfigEntry(entry, { '/list': 'local' });
  assert.match(yamlColumn(root, 'result'), /••••••/);
  assert.doesNotMatch(yamlColumn(root, 'result'), /dshSyncSecret|private/);
});

test('writer refuses incomplete or unrelated choices before editing and applies exactly the resolved preview', async () => {
  const local = { a: 1, b: 0, c: 2, d: 5 };
  const remote = { a: 0, b: 1, c: 3 };
  const base = { a: 0, b: 0, c: 0, d: 5 };
  const rows = [];
  addConfigRow(rows, { id: 'r', moduleName: 'p', override: local });
  const configEditor = makeConfigEditor(rows);
  const snapshot = value => ({ plugins: [{ name: 'p' }], configs: { p: cfg(value) } });
  const baseProfile = { plugins: { p: { config: publicEntries(cfg(base)) } } };
  const apply = fieldChoices => applyConfig({
    configEditor, local: snapshot(local), remote: snapshot(remote), baseProfile, plugin: 'p',
    mode: 'merge', allowLocalOverwrite: true, fieldChoices,
  });
  await assert.rejects(apply({}), { code: 'unresolved-merge' });
  for (const fields of [{ '/c': 'bad' }, { '/a': 'remote' }, { '/other': 'local' }]) {
    await assert.rejects(apply({ r: fields }), { code: 'invalid-merge' });
  }
  assert.equal(configEditor.calls.length, 0);
  assert.deepEqual(baseProfile.plugins.p.config, publicEntries(cfg(base)));
  const choices = { '/c': 'local' };
  const preview = mergeConfigEntry(diff(local, remote, base), choices);
  assert.equal((await apply({ r: choices })).ok, true);
  assert.deepEqual(rows[0].override, parse(yamlColumn(preview.root, 'result')));
  assert.deepEqual(rows[0].override, { a: 1, b: 1, c: 2 });
  assert.deepEqual(baseProfile.plugins.p.config, publicEntries(cfg(remote)));
});

test('a masked baseline cannot authorize deleting an independently changed secret', () => {
  const masked = { apiKey: { $dshSyncSecret: true } };
  for (const [local, remote, path] of [[masked, {}, '/apiKey'], [{}, masked, '/apiKey'], [masked, undefined, '']]) {
    const entry = diff(local, remote, masked);
    assert.deepEqual(mergeConfigEntry(entry).conflicts.map(c => c.path), [path]);
    assert.deepEqual(mergeConfigEntry(entry, { [path]: 'local' }).root.result, local);
    assert.deepEqual(mergeConfigEntry(entry, { [path]: 'remote' }).root.result, remote);
  }
});

test('array choice selects the corresponding hidden values when applying', async () => {
  const localRaw = { list: [{ apiKey: 'private-one', enabled: true }] };
  const remoteRaw = { list: [{ apiKey: 'private-two', enabled: false }] };
  const rows = [];
  addConfigRow(rows, { id: 'r', moduleName: 'p', override: localRaw });
  const configEditor = makeConfigEditor(rows);
  const localCfg = cfg(sanitizeConfig(localRaw).effective);
  localCfg.entries.r.rawEffective = localRaw;
  const remoteCfg = cfg(sanitizeConfig(remoteRaw).effective);
  remoteCfg.secrets = encryptEnvelope({ r: { list: [{ apiKey: 'private-two' }] } }, 'pw', configAad('p'));
  const plugins = [{ name: 'p' }];
  const apply = choices => applyConfig({
    configEditor, plugin: 'p', local: { plugins, configs: { p: localCfg } },
    remote: { plugins, configs: { p: remoteCfg } }, baseProfile: { plugins: {} },
    mode: 'merge', passphrase: 'pw', allowLocalOverwrite: true, fieldChoices: { r: choices },
  });
  await assert.rejects(apply({ '/list/0/apiKey': 'remote' }), { code: 'invalid-merge' });
  await apply({ '/list': 'local' });
  assert.deepEqual(rows[0].override, localRaw);
  await apply({ '/list': 'remote' });
  assert.deepEqual(rows[0].override, remoteRaw);
});

test('a changed array cannot reuse local secrets by index, even with a whole-side action', async () => {
  const raw = { providers: [{ id: 'one', apiKey: 'A' }, { id: 'two', apiKey: 'B' }], theme: 'dark' };
  const changed = { providers: [...raw.providers].reverse(), theme: 'light' };
  const local = sanitizeConfig(raw).effective;
  const remote = sanitizeConfig(changed).effective;
  const entry = diff(local, remote, local);
  const { conflicts } = mergeConfigEntry(entry);
  assert.deepEqual(conflicts.map(c => c.path), ['/providers']);
  assert.equal(conflicts[0].remoteBlocked, true);
  const rows = [];
  addConfigRow(rows, { id: 'r', moduleName: 'p', override: raw });
  const configEditor = makeConfigEditor(rows);
  const localCfg = cfg(local);
  localCfg.entries.r.rawEffective = raw;
  const plugins = [{ name: 'p' }];
  const apply = (mode, choices = {}) => applyConfig({
    configEditor, plugin: 'p', local: { plugins, configs: { p: localCfg } },
    remote: { plugins, configs: { p: cfg(remote) } }, baseProfile: { plugins: { p: { config: publicEntries(localCfg) } } },
    allowLocalOverwrite: true, mode, fieldChoices: { r: choices },
  });
  await assert.rejects(apply('remote'), { code: 'array-secret-unavailable' });
  await assert.rejects(apply('merge', { '/providers': 'remote' }), { code: 'array-secret-unavailable' });
  await assert.rejects(apply('merge'), { code: 'unresolved-merge' });
  assert.equal(configEditor.calls.length, 0);
  assert.equal((await apply('merge', { '/providers': 'local' })).ok, true);
  assert.deepEqual(rows[0].override, { ...raw, theme: 'light' });
});

test('ACP env and header markers stay stable on repeated sanitization and one-sided edits', () => {
  const options = { forceSensitiveKeys: ['env', 'headers'] };
  const raw = { agents: [{ name: 'A', env: { HOST: 'private' }, headers: { 'X-Test': 'private' } }] };
  const local = sanitizeConfig(raw, options).effective;
  const remote = structuredClone(local);
  remote.agents[0].name = 'B';
  assert.deepEqual(sanitizeConfig(local, options).effective, local);
  assert.deepEqual(sanitizeConfig(local).effective, local);
  const secrets = { r: { agents: [{ env: { HOST: 'private' }, headers: { 'X-Test': 'private' } }] } };
  const entry = diff(local, remote, local, { localSecrets: secrets, remoteSecrets: secrets });
  assert.deepEqual(entry.baseEffective, local);
  assert.doesNotMatch(JSON.stringify(entry), /private/);
  assert.equal(mergeConfigEntry(entry).conflicts.length, 0);
  assert.deepEqual(mergeConfigEntry(entry).root.result, remote);
});

test('manual merge result overrides validate paths/markers, resolve conflicts and remove fields', async () => {
  const local = { a: 1, b: 2 };
  const remote = { a: 2, b: 2 };
  const base = { a: 0, b: 2 };
  const rows = [];
  addConfigRow(rows, { id: 'r', moduleName: 'p', override: local });
  const configEditor = makeConfigEditor(rows);
  const snapshot = value => ({ plugins: [{ name: 'p' }], configs: { p: cfg(value) } });
  const apply = fieldOverrides => applyConfig({
    configEditor, local: snapshot(local), remote: snapshot(remote), baseProfile: { plugins: { p: { config: publicEntries(cfg(base)) } } },
    plugin: 'p', mode: 'merge', allowLocalOverwrite: true, fieldChoices: {}, fieldOverrides,
  });
  await assert.rejects(apply({}), { code: 'unresolved-merge' });
  await assert.rejects(apply({ r: { '/missing': { value: 1 } } }), { code: 'invalid-merge' });
  await assert.rejects(apply({ r: { '/a': { value: { $dshSyncSecret: true } } } }), { code: 'invalid-merge' });
  await assert.rejects(apply({ r: { '/a': { value: undefined } } }), { code: 'invalid-merge' });
  assert.equal(configEditor.calls.length, 0);
  assert.equal((await apply({ r: { '/a': { value: 9 } } })).ok, true);
  assert.deepEqual(rows[0].override, { a: 9, b: 2 });

  const rows2 = [];
  addConfigRow(rows2, { id: 'r', moduleName: 'p', override: local });
  const editor2 = makeConfigEditor(rows2);
  const res = await applyConfig({
    configEditor: editor2, local: snapshot(local), remote: snapshot(remote), baseProfile: { plugins: { p: { config: publicEntries(cfg(base)) } } },
    plugin: 'p', mode: 'merge', allowLocalOverwrite: true, fieldChoices: {}, fieldOverrides: { r: { '/a': { value: 1 }, '/b': { remove: true } } },
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows2[0].override, { a: 1 });

  const rows3 = [];
  addConfigRow(rows3, { id: 'r', moduleName: 'p', override: local });
  const editor3 = makeConfigEditor(rows3);
  const token = 'sk-typed-token-1234567890abcdef';
  const res3 = await applyConfig({
    configEditor: editor3, local: snapshot(local), remote: snapshot(remote), baseProfile: { plugins: { p: { config: publicEntries(cfg(base)) } } },
    plugin: 'p', mode: 'merge', allowLocalOverwrite: true,
    fieldChoices: { r: { '/a': 'local' } }, fieldOverrides: { r: { '/b': { value: token } } },
  });
  assert.equal(res3.ok, true);
  assert.ok(res3.warnings.some(w => w.includes('识别为密钥')));
  assert.equal(rows3[0].override.b, token);
});

test('manual plaintext secret result is written and tracked as a secret path', async () => {
  const localRaw = { apiKey: 'old-local', model: 'm1' };
  const remoteRaw = { apiKey: 'old-remote', model: 'm2' };
  const baseRaw = { apiKey: 'base-secret', model: 'm1' };
  const rows = [];
  addConfigRow(rows, { id: 'r', moduleName: 'p', override: localRaw });
  const editor = makeConfigEditor(rows);
  const localCfg = cfg(sanitizeConfig(localRaw).effective);
  localCfg.entries.r.rawEffective = localRaw;
  const remoteCfg = cfg(sanitizeConfig(remoteRaw).effective);
  remoteCfg.secrets = encryptEnvelope({ r: { apiKey: 'old-remote' } }, 'pw', configAad('p'));
  const plugins = [{ name: 'p' }];
  const res = await applyConfig({
    configEditor: editor, plugin: 'p', local: { plugins, configs: { p: localCfg } },
    remote: { plugins, configs: { p: remoteCfg } },
    baseProfile: { plugins: { p: { config: publicEntries(cfg(sanitizeConfig(baseRaw).effective)) } } },
    mode: 'merge', allowLocalOverwrite: true, passphrase: 'pw',
    fieldChoices: {}, fieldOverrides: { r: { '/apiKey': { value: 'manual-new-secret' } } },
  });
  assert.equal(res.ok, true);
  assert.deepEqual(rows[0].override, { apiKey: 'manual-new-secret', model: 'm2' });
});

test('merge skips equal rows and rechecks edited or cleared rows inside editRow', async () => {
  const rows = [];
  const row = addConfigRow(rows, { id: 'r', moduleName: 'p', override: { n: 1 } });
  const same = addConfigRow(rows, { id: 'same', moduleName: 'p', override: { n: 3 } });
  const localCfg = cfg({ n: 1 });
  const remoteCfg = cfg({ n: 2 });
  for (const config of [localCfg, remoteCfg]) config.entries.same = { rowId: 'same', moduleName: 'p', effective: { n: 3 } };
  const plugins = [{ name: 'p' }];
  const baseProfile = { plugins: {} };
  const apply = (editor, side) => applyConfig({
    configEditor: editor, plugin: 'p', local: { plugins, configs: { p: localCfg } },
    remote: { plugins, configs: { p: remoteCfg } }, baseProfile,
    mode: 'merge', allowLocalOverwrite: true, fieldChoices: { r: { [remoteCfg.entries.r ? '/n' : '']: side } },
  });
  const editor = makeConfigEditor(rows);
  same.override.n = 4;
  assert.equal((await apply(editor, 'local')).ok, true);
  assert.equal(editor.calls.length, 0);
  assert.equal(same.override.n, 4);
  const racing = makeConfigEditor(rows, { editRow: (_entry, change) => {
    row.override = { n: 9 };
    row.override = change(row.override, {});
  } });
  for (const clear of [false, true]) {
    if (clear) delete remoteCfg.entries.r;
    delete baseProfile.plugins.p;
    row.override = { n: 1 };
    const failed = await apply(racing, 'remote');
    assert.equal(failed.ok, false);
    assert.equal(failed.baselineUpdated, false);
    assert.match(failed.entryErrors[0].message, /配置已变化/);
    assert.deepEqual(row.override, { n: 9 });
    assert.deepEqual(baseProfile.plugins, {});
  }
});
