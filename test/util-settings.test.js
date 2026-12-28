import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  canonicalJson, deepEqual, deepClone, isPlainObject, isJsonSerializable, isAbsoluteFsPath,
  isValidSshGitUrl, validateGitUrl, isValidBranch, validateSubdir, normalizeSettings,
  coerceStoredSettings, isSafeRelPath, assertSafeRelPath, resolveInside, Mutex, SyncError,
  safeName, shortHash, truncate, errorToWire, toSyncError, isJunctionLike,
} from '../lib/util.js';
import { DEFAULT_SETTINGS } from '../lib/constants.js';
import { mkTemp, rmDir } from './helpers.js';

test('canonicalJson sorts keys, omits undefined and normalizes non-finite numbers', () => {
  assert.equal(canonicalJson({ b: 1, a: 2 }), '{"a":2,"b":1}');
  assert.equal(canonicalJson({ b: 1, a: 2 }), canonicalJson({ a: 2, b: 1 }));
  assert.equal(canonicalJson({ x: undefined, y: 1 }), '{"y":1}');
  assert.equal(canonicalJson([1, undefined, NaN]), '[1,null,null]');
  assert.equal(canonicalJson({ n: Infinity }), '{"n":null}');
  assert.equal(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), true);
  assert.equal(deepEqual({ a: 1 }, { a: 2 }), false);
  assert.deepEqual(deepClone({ a: { b: [1] } }), { a: { b: [1] } });
});

test('isPlainObject and isJsonSerializable reject non-plain objects, cycles, functions', () => {
  assert.equal(isPlainObject({}), true);
  assert.equal(isPlainObject([]), false);
  assert.equal(isPlainObject(new Date()), false);
  assert.equal(isPlainObject(null), false);
  assert.equal(isJsonSerializable({ a: [1, 'x', null, true] }), true);
  assert.equal(isJsonSerializable({ a: undefined }), false);
  assert.equal(isJsonSerializable({ a: () => 1 }), false);
  assert.equal(isJsonSerializable({ a: 1n }), false);
  assert.equal(isJsonSerializable(new Date()), false);
  const cyc = { a: 1 };
  cyc.self = cyc;
  assert.equal(isJsonSerializable(cyc), false);
  const shared = { x: 1 };
  assert.equal(isJsonSerializable({ a: shared, b: shared }), true);
});

test('SSH git URL validation accepts only SSH forms', () => {
  assert.equal(isValidSshGitUrl('git@gitee.com:example/data-sync.git'), true);
  assert.equal(isValidSshGitUrl('ssh://git@github.com/org/repo.git'), true);
  assert.equal(isValidSshGitUrl('ssh://git@github.com:22/org/repo.git'), true);
  for (const bad of [
    'https://github.com/a/b.git', 'http://x/y.git', 'file:///tmp/repo', 'git://x/y.git',
    '/tmp/repo', 'C:\\repo', 'git@gitee.com:repo with space', '-oops', '', null,
    'git@-host:repo', 'ssh://', 'ssh://host',
  ]) {
    assert.equal(isValidSshGitUrl(bad), false, `should reject ${String(bad)}`);
  }
  assert.throws(() => validateGitUrl('https://x/y'), (e) => e instanceof SyncError && e.code === 'invalid-settings');
});

test('branch validation follows git ref rules conservatively', () => {
  for (const ok of ['main', 'release/1.0', 'feature/x-y_z.1', 'v1']) {
    assert.equal(isValidBranch(ok), true, ok);
  }
  for (const bad of ['', '-main', '/main', 'main/', 'a..b', 'a//b', 'x.lock', 'a@{b}', 'a b', 'a~b', 'a^b', 'a:b', 'a?b', 'a*b', 'a[b', '.hidden', 'main.', '/a', 'a/../b']) {
    assert.equal(isValidBranch(bad), false, JSON.stringify(bad));
  }
});

test('subdir validation rejects absolute/traversal/.git and bad chars', () => {
  assert.equal(validateSubdir('dsh-sync'), 'dsh-sync');
  assert.equal(validateSubdir('a/b-c_d@e'), 'a/b-c_d@e');
  for (const bad of ['', '/a', 'a/', 'a\\b', '../a', 'a/../b', '.', 'a/./b', '.git', 'a/.git/b', 'a b', 'a//b']) {
    assert.throws(() => validateSubdir(bad), (e) => e instanceof SyncError && e.code === 'invalid-settings', JSON.stringify(bad));
  }
});

test('normalizeSettings keeps known keys only, expands ~, rejects cacheDir inside profile or home', () => {
  const home = path.join(mkTemp('dsh-home-'), 'home');
  const profileDir = path.join(home, 'profiles', 'desktop');
  fs.mkdirSync(profileDir, { recursive: true });
  const out = normalizeSettings({
    gitUrl: 'git@gitee.com:a/b.git',
    branch: 'main',
    subdir: 'sync',
    sshKeyPath: '~/.ssh/id_ed25519',
    cacheDir: path.join(home, 'cache'),
    syncSecrets: true,
    passphrase: 'must-not-stick',
    unknown: 1,
  }, { home, profileDir });
  assert.equal(out.sshKeyPath, path.join(home, '.ssh', 'id_ed25519'));
  assert.equal(out.cacheDir, path.join(home, 'cache'));
  assert.equal(out.syncSecrets, true);
  assert.equal('passphrase' in out, false);
  assert.equal('unknown' in out, false);
  assert.deepEqual(normalizeSettings(null).gitUrl, DEFAULT_SETTINGS.gitUrl);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, cacheDir: path.join(profileDir, 'x') }, { home, profileDir }), /profile/);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, cacheDir: home }, { home, profileDir }), /home/);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, cacheDir: 'relative' }), /绝对路径/);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, sshKeyPath: 'rel/key' }), /绝对路径/);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, syncSecrets: 'yes' }), /布尔/);
  // invalid stored values fall back per-field
  const coerced = coerceStoredSettings({
    gitUrl: 'https://bad', branch: 'ok-branch', subdir: '../bad', sshKeyPath: 'rel', cacheDir: 'rel', syncSecrets: 'yes',
  }, { home, profileDir });
  assert.equal(coerced.gitUrl, DEFAULT_SETTINGS.gitUrl);
  assert.equal(coerced.branch, 'ok-branch');
  assert.equal(coerced.subdir, DEFAULT_SETTINGS.subdir);
  assert.equal(coerced.syncSecrets, false);
  assert.equal(coerced.sshKeyPath, '');
  rmDir(path.dirname(home));
});

test('safe relative path and resolveInside reject traversal and symlinks', () => {
  assert.equal(isSafeRelPath('a/b.txt'), true);
  for (const bad of ['', '/a', 'a\\b', 'a//b', '../a', 'a/../b', './a', 'a/./b', 'C:/x', 'a/']) {
    assert.equal(isSafeRelPath(bad), false, JSON.stringify(bad));
  }
  const root = mkTemp('resolve-');
  try {
    assert.equal(resolveInside(root, 'a/b.txt'), path.join(root, 'a', 'b.txt'));
    assert.throws(() => resolveInside(root, '../evil'), (e) => e.code === 'unsafe-path');
    fs.mkdirSync(path.join(root, 'real'));
    fs.symlinkSync(path.join(root, 'real'), path.join(root, 'link'), 'junction');
    if (process.platform === 'win32') {
      assert.equal(isJunctionLike(path.join(root, 'link')), true);
      assert.equal(isJunctionLike(path.join(root, 'real')), false);
    }
    assert.throws(() => resolveInside(root, 'link/x'), (e) => e.code === 'unsafe-path');
  } finally {
    rmDir(root);
  }
});

test('Mutex rejects concurrent calls immediately and releases after failure', async () => {
  const m = new Mutex();
  let release;
  const first = m.run(() => new Promise((resolve) => { release = resolve; }));
  await assert.rejects(m.run(async () => 1), (e) => e.code === 'busy' && e.status === 409);
  release('ok');
  assert.equal(await first, 'ok');
  await assert.rejects(m.run(async () => { throw new Error('boom'); }), /boom/);
  assert.equal(await m.run(async () => 'next'), 'next');
});

test('misc utilities: safeName stable, truncate, errorToWire', () => {
  assert.equal(safeName('@scope/pkg'), safeName('@scope/pkg'));
  assert.match(safeName('@scope/pkg'), /^scope__pkg-[0-9a-f]{8}$/);
  assert.equal(safeName('../../evil'), `..__..__evil-${shortHash('../../evil', 8)}`);
  assert.equal(truncate('abcdef', 3), 'abc…');
  assert.equal(truncate('ab', 3), 'ab');
  assert.equal(isAbsoluteFsPath('C:\\x'), true);
  assert.equal(isAbsoluteFsPath('/x'), true);
  assert.equal(isAbsoluteFsPath('x'), false);
  const e = toSyncError(new Error('x'), 'fallback');
  assert.equal(e.code, 'fallback');
  assert.deepEqual(errorToWire(new SyncError('c', 'm', { a: 1 })), { code: 'c', message: 'm', details: { a: 1 } });
});

test('resolveInside rejects missing required paths and non-directory components', () => {
  const root = mkTemp('resolve2-');
  try {
    fs.writeFileSync(path.join(root, 'file'), 'x');
    assert.throws(() => resolveInside(root, 'file/sub', { allowMissing: true }), (e) => e.code === 'unsafe-path');
    assert.throws(() => resolveInside(root, 'nope', { allowMissing: false }), (e) => e.code === 'not-found');
  } finally {
    rmDir(root);
  }
});

test('assertSafeRelPath throws SyncError unsafe-path', () => {
  assert.throws(() => assertSafeRelPath('../x'), (e) => e instanceof SyncError && e.code === 'unsafe-path');
});