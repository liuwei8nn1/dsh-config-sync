import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parsePointer, escapeToken, joinPointer, getAtPointer, setAtPointer, deleteAtPointer,
  diffJson, lineDiff, splitLines,
} from '../lib/diff.js';
import {
  parseSemver, compareSemver, compareVersions, versionsDiffer,
  configStateFor, dataStateFor, computeFileStates, aggregateDataState, comparePlugins,
  diffConfigs, hashEntries, publicEntries, localFileMap, remoteFileMap,
} from '../lib/compare.js';

function cfg(entries) {
  return { entries };
}
function entry(effective, extra = {}) {
  return { rowId: 'r1', moduleName: 'mod', effective, ...extra };
}

test('JSON pointers escape/unescape and resolve values', () => {
  assert.deepEqual(parsePointer('/a~1b/c~0d/0'), ['a/b', 'c~d', '0']);
  assert.deepEqual(parsePointer(''), []);
  assert.equal(escapeToken('a/b~c'), 'a~1b~0c');
  assert.equal(joinPointer('/x', 'a/b'), '/x/a~1b');
  assert.deepEqual(getAtPointer({ a: { b: [1, 2] } }, '/a/b/1'), { found: true, value: 2 });
  assert.equal(getAtPointer({ a: 1 }, '/a/0').found, false);
  const root = {};
  setAtPointer(root, '/a/b~/c', 5);
  assert.deepEqual(root, { a: { 'b~': { c: 5 } } });
  setAtPointer(root, '/arr/2', 'z');
  assert.deepEqual(root.arr, [null, null, 'z']);
  assert.equal(deleteAtPointer(root, '/arr/1'), true);
  assert.deepEqual(root.arr, [null, 'z']);
  assert.equal(deleteAtPointer(root, '/nope/x'), false);
});

test('diffJson reports added/removed/changed paths with optional base', () => {
  const local = { a: 1, b: { c: 2, d: 3 }, onlyLocal: 'x' };
  const remote = { a: 1, b: { c: 5, e: 4 }, onlyRemote: 'y' };
  const diffs = diffJson(local, remote, { a: 1, b: { c: 2, d: 3 }, onlyLocal: 'x' });
  const byPath = Object.fromEntries(diffs.map((d) => [d.path, d]));
  assert.equal(byPath['/b/c'].kind, 'changed');
  assert.equal(byPath['/b/c'].base, 2);
  assert.equal(byPath['/b/d'].kind, 'removed');
  assert.deepEqual(byPath['/b/d'].remote, { missing: true });
  assert.equal(byPath['/b/e'].kind, 'added');
  assert.deepEqual(byPath['/b/e'].local, { missing: true });
  assert.equal(byPath['/onlyLocal'].kind, 'removed');
  assert.equal(byPath['/onlyRemote'].kind, 'added');
  assert.equal(byPath['/a'], undefined);
  assert.deepEqual(diffJson({ a: [1, 2] }, { a: [1, 3] }).map((d) => d.path), ['/a']);
  assert.deepEqual(diffJson(undefined, { a: 1 }).map((d) => d.kind), ['added']);
});

test('lineDiff marks unchanged, removed and added lines with 1-based numbers', () => {
  assert.deepEqual(splitLines(''), []);
  assert.deepEqual(splitLines('a\r\nb'), ['a', 'b']);
  const out = lineDiff('a\nb\nc\n', 'a\nx\nc\n');
  assert.deepEqual(out.map((x) => `${x.t}${x.text}`), [' a', '-b', '+x', ' c', ' ']);
  assert.equal(out[0].a, 1);
  assert.equal(out[1].a, 2);
  assert.equal(out[2].b, 2);
  assert.equal(out[3].a, 3);
  assert.equal(out[4].text, '');
});

test('compareVersions compares semver; non-semver is incomparable/unknown', () => {
  assert.deepEqual(parseSemver('1.2.3-beta.1+build'), { major: 1, minor: 2, patch: 3, prerelease: ['beta', '1'] });
  assert.equal(parseSemver('v1.2'), null);
  assert.equal(compareSemver('1.2.3', '1.2.4'), -1);
  assert.equal(compareSemver('1.2.3-beta', '1.2.3'), -1);
  assert.equal(compareSemver('1.2.3-alpha.2', '1.2.3-alpha.10'), -1);
  assert.equal(compareVersions('1.0.0', '2.0.0'), 'remote-newer');
  assert.equal(compareVersions('2.0.0', '1.0.0'), 'local-newer');
  assert.equal(compareVersions('1.0.0', '1.0.0'), 'equal');
  assert.equal(compareVersions('abc', '1.0.0'), 'incomparable');
  assert.equal(compareVersions(null, '1.0.0'), 'unknown');
  assert.equal(versionsDiffer('1.0.0', '1.0.1'), true);
  assert.equal(versionsDiffer('', '1.0.1'), false);
});

test('configStateFor covers none/equal/remote-changed/local-changed/conflict/version-conflict/unsyncable', () => {
  const v1 = { a: 1 };
  const v2 = { a: 2 };
  const base = publicEntries(cfg({ r1: entry(v1) }));
  assert.equal(configStateFor({}).state, 'none');
  assert.equal(configStateFor({ localConfig: cfg({ r1: entry(v1) }), remoteConfig: cfg({ r1: entry(v1) }) }).state, 'equal');
  assert.equal(configStateFor({ localConfig: cfg({ r1: entry(v1) }), remoteConfig: cfg({ r1: entry(v2) }), baseEntries: base }).state, 'remote-changed');
  assert.equal(configStateFor({ localConfig: cfg({ r1: entry(v2) }), remoteConfig: cfg({ r1: entry(v1) }), baseEntries: base }).state, 'local-changed');
  assert.equal(configStateFor({ localConfig: cfg({ r1: entry(v2) }), remoteConfig: cfg({ r1: entry({ a: 3 }) }), baseEntries: base }).state, 'conflict');
  assert.equal(configStateFor({ localConfig: cfg({ r1: entry(v1) }), remoteConfig: cfg({ r1: entry(v1) }) }).basePresent, false);
  // version mismatch forces version-conflict even when values are equal
  const ver = configStateFor({
    localConfig: cfg({ r1: entry(v1) }), remoteConfig: cfg({ r1: entry(v1) }),
    localVersion: '1.0.0', remoteVersion: '2.0.0',
  });
  assert.equal(ver.state, 'version-conflict');
  assert.equal(ver.forcedByVersion, true);
  assert.equal(ver.conflict, true);
  // resolution suppresses it only when versions and hashes match
  const resolution = {
    localVersion: '1.0.0', remoteVersion: '2.0.0',
    localConfigHash: ver.localHash, remoteConfigHash: ver.remoteHash,
  };
  const suppressed = configStateFor({
    localConfig: cfg({ r1: entry(v1) }), remoteConfig: cfg({ r1: entry(v1) }),
    localVersion: '1.0.0', remoteVersion: '2.0.0', resolution,
  });
  assert.equal(suppressed.state, 'equal');
  assert.equal(suppressed.suppressed, true);
  const staleResolution = configStateFor({
    localConfig: cfg({ r1: entry(v2) }), remoteConfig: cfg({ r1: entry(v1) }),
    localVersion: '1.0.0', remoteVersion: '2.0.0', resolution,
  });
  assert.equal(staleResolution.state, 'version-conflict');
  // unsyncable
  const unsync = configStateFor({
    localConfig: cfg({ r1: entry(null, { unsyncableReason: 'js expr' }) }),
    remoteConfig: cfg({ r1: entry(v1) }),
  });
  assert.equal(unsync.state, 'unsyncable');
  assert.equal(unsync.conflict, false);
  assert.equal(unsync.unsyncable, true);
});

test('dataStateFor covers equal/remote-only/local-only/remote-changed/local-changed/conflict/diverged/omitted/locked', () => {
  const localData = (files, extra = {}) => ({
    files: Object.fromEntries(Object.entries(files).map(([p, sha]) => [p, { sha256: sha, size: 3, kind: 'text' }])),
    ...extra,
  });
  const remoteData = (files) => ({
    filesByPath: Object.fromEntries(Object.entries(files).map(([p, meta]) => [p, typeof meta === 'string' ? { sha256: meta, size: 3, kind: 'text' } : meta])),
  });
  assert.equal(dataStateFor({}).state, 'none');
  assert.equal(dataStateFor({ localData: localData({ 'a.txt': 'h1' }), remoteData: remoteData({ 'a.txt': 'h1' }) }).state, 'equal');
  assert.equal(dataStateFor({ localData: null, remoteData: remoteData({ 'a.txt': 'h1' }) }).state, 'remote-changed');
  assert.equal(dataStateFor({ localData: localData({ 'a.txt': 'h1' }), remoteData: null }).state, 'local-changed');
  const base = { 'a.txt': 'h1' };
  assert.equal(dataStateFor({ localData: localData({ 'a.txt': 'h1' }), remoteData: remoteData({ 'a.txt': 'h2' }), baseData: base }).state, 'remote-changed');
  assert.equal(dataStateFor({ localData: localData({ 'a.txt': 'h2' }), remoteData: remoteData({ 'a.txt': 'h1' }), baseData: base }).state, 'local-changed');
  assert.equal(dataStateFor({ localData: localData({ 'a.txt': 'h2' }), remoteData: remoteData({ 'a.txt': 'h3' }), baseData: base }).state, 'conflict');
  assert.equal(dataStateFor({ localData: localData({ 'a.txt': 'h1' }), remoteData: remoteData({ 'a.txt': 'h2' }) }).state, 'conflict');
  // diverged: one remote-only + one local-only
  assert.equal(dataStateFor({
    localData: localData({ 'local.txt': 'h1' }), remoteData: remoteData({ 'remote.txt': 'h2' }),
  }).state, 'diverged');
  // secret local omitted
  const secretLocal = localData({}, {
    secretFiles: { '.env': { sha256: 'h9', size: 5, kind: 'text' } },
  });
  const omitted = dataStateFor({ localData: secretLocal, remoteData: null, encryptionEnabled: false });
  assert.equal(omitted.state, 'local-changed');
  assert.equal(omitted.files['.env'].status, 'local-secret-omitted');
  assert.equal(omitted.secretsOmitted, 1);
  // remote encrypted locked -> needs-passphrase
  const locked = dataStateFor({
    localData: null,
    remoteData: remoteData({ '.env': { encrypted: true, size: 5, kind: 'text' } }),
    encryptionEnabled: true,
  });
  assert.equal(locked.state, 'needs-passphrase');
  assert.equal(locked.files['.env'].status, 'remote-encrypted-locked');
  // decrypted secret matches local -> equal
  const decrypted = dataStateFor({
    localData: secretLocal,
    remoteData: remoteData({ '.env': { encrypted: true, size: 5, kind: 'text' } }),
    encryptionEnabled: true,
    decryptedSecrets: { '.env': { sha256: 'h9' } },
  });
  assert.equal(decrypted.files['.env'].status, 'equal');
  assert.equal(decrypted.state, 'equal');
});

test('computeFileStates counts and aggregateDataState precedence', () => {
  const { files, counts } = computeFileStates({
    localFiles: { a: { sha256: 'h1' }, b: { sha256: 'h2' } },
    remoteFiles: { a: { sha256: 'h1' }, c: { sha256: 'h3' } },
    base: {},
  });
  assert.equal(files.a.status, 'equal');
  assert.equal(files.b.status, 'local-only');
  assert.equal(files.c.status, 'remote-only');
  assert.deepEqual(counts, { equal: 1, 'local-only': 1, 'remote-only': 1 });
  assert.equal(aggregateDataState(files), 'diverged');
  assert.equal(aggregateDataState({}), 'none');
  assert.equal(aggregateDataState({ x: { status: 'conflict' }, y: { status: 'remote-encrypted-locked' } }), 'conflict');
  assert.equal(aggregateDataState({ x: { status: 'remote-encrypted-locked' } }), 'needs-passphrase');
});

test('localFileMap and remoteFileMap normalize metadata', () => {
  const lm = localFileMap({
    files: { 'a.txt': { sha256: 'h1', size: 2, kind: 'text' } },
    secretFiles: { '.env': { sha256: 'h2', size: 3, kind: 'text' } },
    secretOmitted: ['x.key'],
  }, false);
  assert.equal(lm['a.txt'].sha256, 'h1');
  assert.equal(lm['.env'].secret, true);
  assert.equal(lm['.env'].omitted, true);
  assert.equal(lm['x.key'].omitted, true);
  const rm = remoteFileMap({
    filesByPath: {
      'a.txt': { sha256: 'h1', size: 2, kind: 'text' },
      '.env': { encrypted: true, size: 3, kind: 'text' },
    },
  });
  assert.equal(rm['a.txt'].sha256, 'h1');
  assert.equal(rm['.env'].locked, true);
});

test('comparePlugins builds rows, actions and summary for all plugin situations', () => {
  const local = {
    plugins: [
      { name: 'same', version: '1.0.0', enabled: true, spec: 'same@1.0.0', sourceKind: 'registry' },
      { name: 'cfgUpdate', version: '1.0.0', enabled: true, spec: 'cfgUpdate@1.0.0', sourceKind: 'registry' },
      { name: 'upgradable', version: '1.0.0', enabled: true, spec: 'upgradable@1.0.0', sourceKind: 'registry' },
      { name: 'enabledDiff', version: '1.0.0', enabled: false, spec: 'enabledDiff@1.0.0', sourceKind: 'registry' },
      { name: 'localOnly', version: '1.0.0', enabled: true, spec: 'localOnly@1.0.0', sourceKind: 'registry' },
    ],
    localOnlyPlugins: [{ name: 'pathOnly', version: '0.1.0', spec: 'link:../x', sourceKind: 'local', enabled: true, removable: false }],
    configs: {
      same: cfg({ r1: entry({ a: 1 }) }),
      cfgUpdate: cfg({ r1: entry({ a: 1 }) }),
      upgradable: cfg({ r1: entry({ a: 1 }) }),
    },
    data: {
      cfgUpdate: { files: { 'x.txt': { sha256: 'h1', size: 1, kind: 'text' } } },
    },
  };
  const remote = {
    plugins: [
      { name: 'same', version: '1.0.0', enabled: true, spec: 'same@1.0.0', sourceKind: 'registry' },
      { name: 'cfgUpdate', version: '1.0.0', enabled: true, spec: 'cfgUpdate@1.0.0', sourceKind: 'registry' },
      { name: 'upgradable', version: '2.0.0', enabled: true, spec: 'upgradable@2.0.0', sourceKind: 'registry' },
      { name: 'enabledDiff', version: '1.0.0', enabled: true, spec: 'enabledDiff@1.0.0', sourceKind: 'registry' },
      { name: 'remoteOnly', version: '1.0.0', enabled: true, spec: 'remoteOnly@1.0.0', sourceKind: 'registry' },
    ],
    configs: {
      same: cfg({ r1: entry({ a: 1 }) }),
      cfgUpdate: cfg({ r1: entry({ a: 2 }) }),
      upgradable: cfg({ r1: entry({ a: 1 }) }),
    },
    data: {
      cfgUpdate: { filesByPath: { 'x.txt': { sha256: 'h2', size: 1, kind: 'text' } } },
    },
  };
  const baselineProfile = {
    plugins: {
      cfgUpdate: {
        version: '1.0.0', spec: 'cfgUpdate@1.0.0', enabled: true,
        config: publicEntries(cfg({ r1: entry({ a: 1 }) })),
        data: { 'x.txt': 'h1' },
      },
    },
  };
  const { rows, summary } = comparePlugins({ local, remote, baselineProfile });
  const byName = Object.fromEntries(rows.map((r) => [r.name, r]));
  assert.equal(byName.same.config.state, 'equal');
  assert.equal(byName.same.data.state, 'none');
  assert.equal(byName.cfgUpdate.config.state, 'remote-changed');
  assert.equal(byName.cfgUpdate.actions.applyConfig, true);
  assert.equal(byName.cfgUpdate.data.state, 'remote-changed');
  assert.equal(byName.cfgUpdate.actions.applyData, true);
  assert.equal(byName.upgradable.versionCompare, 'remote-newer');
  assert.equal(byName.upgradable.versionMismatch, true);
  assert.equal(byName.upgradable.config.state, 'version-conflict');
  assert.equal(byName.upgradable.actions.upgrade, true);
  assert.equal(byName.upgradable.actions.resolveVersion, true);
  assert.equal(byName.enabledDiff.enabledMismatch, true);
  assert.equal(byName.enabledDiff.actions.setEnabled, true);
  assert.equal(byName.localOnly.localOnly, false);
  assert.equal(byName.localOnly.actions.remove, true);
  assert.equal(byName.remoteOnly.actions.install, true);
  assert.equal(byName.pathOnly.localPathOnly, true);
  assert.equal(byName.pathOnly.removable, false);
  assert.equal(byName.pathOnly.config.state, 'none');
  assert.equal(summary.total, 7);
  assert.equal(summary.updatable, 1);
  assert.equal(summary.remoteOnly, 1);
  assert.equal(summary.localOnly, 1);
  assert.equal(summary.localPathOnly, 1);
  assert.equal(summary.enabledMismatch, 1);
  assert.equal(summary.versionConflicts, 1);
  assert.equal(summary.configRemoteChanged, 1);
  assert.equal(summary.dataRemoteChanged, 1);
});

test('diffConfigs builds per-entry diffs with unsyncable entries and secret paths', () => {
  const localConfig = cfg({
    r1: entry({ a: 1, token: { $dshSyncSecret: true } }, { secretPaths: ['/token'] }),
  });
  const remoteConfig = cfg({
    r1: entry({ a: 2, token: { $dshSyncSecret: true } }),
    r2: entry({ b: 2 }, { unsyncableReason: 'bad' }),
  });
  const out = diffConfigs({ localConfig, remoteConfig });
  assert.equal(out.entries.length, 1);
  assert.equal(out.entries[0].rowId, 'r1');
  assert.deepEqual(out.entries[0].diffs.map((d) => d.path), ['/a']);
  assert.equal(out.entries[0].localPresent, true);
  assert.equal(out.entries[0].remotePresent, true);
  assert.equal(out.unsyncable.length, 1);
  assert.equal(out.unsyncable[0].side, 'remote');
  assert.deepEqual(out.secretPaths.local.r1, ['/token']);
  assert.equal(hashEntries({ a: 1 }) === hashEntries({ a: 1 }), true);
  assert.notEqual(hashEntries({ a: 1 }), hashEntries({ a: 2 }));
});

test('configStateFor treats a known baseline with null config as three-way baseline (not unknown)', () => {
  // Baseline entry exists with config: null, remote has no config, local added one -> local-changed.
  assert.equal(configStateFor({
    localConfig: cfg({ r1: entry({ a: 1 }) }),
    remoteConfig: null,
    baseEntries: null,
    baselineKnown: true,
  }).state, 'local-changed');
  // Mirror case: local has no config, remote added one -> remote-changed.
  assert.equal(configStateFor({
    localConfig: null,
    remoteConfig: cfg({ r1: entry({ a: 1 }) }),
    baseEntries: null,
    baselineKnown: true,
  }).state, 'remote-changed');
  // Unknown baseline (no plugin entry) still flags both-sides-differ as conflict.
  assert.equal(configStateFor({
    localConfig: cfg({ r1: entry({ a: 1 }) }),
    remoteConfig: cfg({ r1: entry({ a: 2 }) }),
    baseEntries: null,
    baselineKnown: false,
  }).state, 'conflict');
  // Known baseline with null config, both sides added different configs -> conflict.
  assert.equal(configStateFor({
    localConfig: cfg({ r1: entry({ a: 1 }) }),
    remoteConfig: cfg({ r1: entry({ a: 2 }) }),
    baseEntries: null,
    baselineKnown: true,
  }).state, 'conflict');

  // End-to-end through comparePlugins: baseline plugin entry exists with config: null.
  const local = {
    plugins: [{ name: 'modsearch', version: '5.10.19', enabled: true, spec: '@liustack/modsearch@5.10.19', sourceKind: 'registry' }],
    configs: { modsearch: cfg({ r1: entry({ a: 1 }) }) },
    data: {},
  };
  const remote = {
    plugins: [{ name: 'modsearch', version: '5.10.19', enabled: true, spec: '@liustack/modsearch@5.10.19', sourceKind: 'registry' }],
    configs: {},
    data: {},
  };
  const baselineProfile = {
    plugins: {
      modsearch: { version: '5.10.19', spec: '@liustack/modsearch@5.10.19', enabled: true, config: null, data: null },
    },
  };
  const { rows, summary } = comparePlugins({ local, remote, baselineProfile });
  assert.equal(rows[0].config.state, 'local-changed');
  assert.equal(rows[0].config.conflict, false);
  assert.equal(summary.conflicts, 0);
  // Without the baseline plugin entry the same inputs are an unknown-baseline conflict.
  const unknown = comparePlugins({ local, remote, baselineProfile: null });
  assert.equal(unknown.rows[0].config.state, 'conflict');
  assert.equal(unknown.summary.conflicts, 1);
});