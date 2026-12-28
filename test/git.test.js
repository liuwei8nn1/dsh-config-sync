import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  runGit, mapGitError, isGitRepo, currentHead, remoteBranchHead, getOriginUrl,
  syncFromRemote, commitAndPush, safeProfileDir,
} from '../lib/git.js';
import { mkTemp, rmDir, initBareRemote, git } from './helpers.js';

test('mapGitError maps failure classes to stable codes', () => {
  assert.equal(mapGitError({ code: 'ENOENT' }, '', ['clone']).code, 'git-missing');
  assert.equal(mapGitError({ killed: true }, '', ['clone']).code, 'timeout');
  assert.equal(mapGitError({}, 'Permission denied (publickey).', ['fetch']).code, 'auth-failed');
  assert.equal(mapGitError({}, 'fatal: Could not resolve hostname foo', ['fetch']).code, 'network');
  assert.equal(mapGitError({}, '! [rejected] main -> main (non-fast-forward)', ['push']).code, 'remote-changed');
  assert.equal(mapGitError({}, 'remote: Repository not found', ['fetch']).code, 'not-found');
  assert.equal(mapGitError({}, 'fatal: destination path exists already exists and is not an empty directory', ['clone']).code, 'cache-dir-invalid');
  assert.equal(mapGitError({}, 'some other failure', ['status']).code, 'git-error');
});

test('syncFromRemote clones, fetches, force-checks out branch and updates origin URL', async () => {
  const base = mkTemp('git-sync-');
  try {
    const { remoteDir, seedDir, url } = initBareRemote(base);
    const workdir = path.join(base, 'work');
    const first = await syncFromRemote({ workdir, remoteUrl: url, branch: 'main' });
    assert.equal(first.cloned, true);
    assert.equal(first.branch, 'main');
    assert.equal(isGitRepo(workdir), true);
    assert.match(first.head, /^[0-9a-f]{40}$/);
    assert.equal(first.head, first.remoteHead);
    assert.equal(await getOriginUrl(workdir), url);
    assert.equal(await remoteBranchHead(workdir, 'main'), first.remoteHead);
    assert.equal(await currentHead(workdir), first.head);

    // push a new commit from the seed clone
    fs.writeFileSync(path.join(seedDir, 'README.md'), 'seed v2\n');
    git(['add', 'README.md'], seedDir);
    git(['commit', '-m', 'v2'], seedDir);
    git(['push', 'origin', 'main'], seedDir);
    const second = await syncFromRemote({ workdir, remoteUrl: url, branch: 'main' });
    assert.equal(second.cloned, false);
    assert.notEqual(second.head, first.head);
    assert.equal(second.head, second.remoteHead);
    assert.equal(fs.readFileSync(path.join(workdir, 'README.md'), 'utf8').trim(), 'seed v2');

    // a new remote branch with no existing tracking ref still checks out (empty branch)
    const third = await syncFromRemote({ workdir, remoteUrl: url, branch: 'feature/new' });
    assert.equal(third.branch, 'feature/new');
    assert.equal(third.remoteHead, null);

    // option injection and invalid branch are refused before invoking git
    await assert.rejects(syncFromRemote({ workdir, remoteUrl: '-oops', branch: 'main' }), (e) => e.code === 'invalid-git-url');
    await assert.rejects(syncFromRemote({ workdir, remoteUrl: url, branch: '-bad' }), (e) => e.code === 'invalid-settings');

    // changing remote URL updates origin
    const other = initBareRemote(path.join(base, 'other'));
    const moved = await syncFromRemote({ workdir: path.join(base, 'work2'), remoteUrl: other.url, branch: 'main' });
    assert.equal(moved.cloned, true);

    // changing remote URL for an existing cache re-clones instead of carrying old commits/files over
    fs.writeFileSync(path.join(other.seedDir, 'README.md'), 'other repo\n');
    git(['add', 'README.md'], other.seedDir);
    git(['commit', '-m', 'other'], other.seedDir);
    git(['push', 'origin', 'main'], other.seedDir);
    const switched = await syncFromRemote({ workdir, remoteUrl: other.url, branch: 'main' });
    assert.equal(switched.cloned, true);
    assert.equal(await getOriginUrl(workdir), other.url);
    assert.equal(fs.readFileSync(path.join(workdir, 'README.md'), 'utf8').trim(), 'other repo');
  } finally {
    rmDir(base);
  }
});

test('isGitRepo and syncFromRemote recover a partial cache left by an interrupted clone', async () => {
  const base = mkTemp('git-partial-');
  try {
    const { url } = initBareRemote(base);
    const workdir = path.join(base, 'repo-0123456789ab');
    fs.mkdirSync(path.join(workdir, '.git', 'objects'), { recursive: true });
    fs.writeFileSync(path.join(workdir, 'stale.txt'), 'leftover');
    assert.equal(isGitRepo(workdir), false);
    const synced = await syncFromRemote({ workdir, remoteUrl: url, branch: 'main' });
    assert.equal(synced.cloned, true);
    assert.equal(isGitRepo(workdir), true);
    assert.equal(fs.existsSync(path.join(workdir, 'stale.txt')), false);
    assert.equal(fs.existsSync(path.join(workdir, 'README.md')), true);
  } finally {
    rmDir(base);
  }
});

test('commitAndPush writes only the profile subtree, commits, pushes, and detects no-op / stale head', async () => {
  const base = mkTemp('git-push-');
  try {
    const { remoteDir, seedDir, url } = initBareRemote(base);
    const workdir = path.join(base, 'work');
    const subdir = 'dsh-sync';
    const profile = 'desktop';
    const synced = await syncFromRemote({ workdir, remoteUrl: url, branch: 'main' });
    const applyChanges = (profileDir) => {
      fs.writeFileSync(path.join(profileDir, 'plugins.json'), JSON.stringify({ plugins: [] }));
      fs.mkdirSync(path.join(profileDir, 'configs'), { recursive: true });
      fs.writeFileSync(path.join(profileDir, 'configs', 'p.json'), '{}');
    };
    const res = await commitAndPush({
      workdir, remoteUrl: url, branch: 'main', subdir, profile,
      expectedHead: synced.remoteHead, message: 'chore: sync', applyChanges,
    });
    assert.equal(res.noChanges, false);
    assert.notEqual(res.head, synced.head);
    assert.equal(res.branch, 'main');
    // commit should contain only the profile subtree
    const files = git(['show', '--name-only', '--pretty=format:', res.head], remoteDir).trim().split(/\r?\n/).filter(Boolean).sort();
    assert.deepEqual(files, [
      `${subdir}/profiles/${profile}/configs/p.json`,
      `${subdir}/profiles/${profile}/plugins.json`,
    ].sort());
    // re-running with identical content produces no commit
    const unchanged = await commitAndPush({
      workdir, remoteUrl: url, branch: 'main', subdir, profile,
      expectedHead: res.head, message: 'chore: sync again', applyChanges,
    });
    assert.equal(unchanged.noChanges, true);
    assert.equal(unchanged.head, res.head);
    // stale expectedHead is rejected as remote-changed
    await assert.rejects(commitAndPush({
      workdir, remoteUrl: url, branch: 'main', subdir, profile,
      expectedHead: '0000000000000000000000000000000000000000', message: 'stale', applyChanges,
    }), (e) => e.code === 'remote-changed' && e.status === 409);
    // verify remote actually has the file by cloning into a separate directory
    const cloneDir = path.join(base, 'verify');
    git(['clone', url, cloneDir], base);
    assert.equal(JSON.parse(fs.readFileSync(path.join(cloneDir, subdir, 'profiles', profile, 'plugins.json'), 'utf8')).plugins.length, 0);
    // unrelated files in workdir are untouched and not staged by our commit
    fs.writeFileSync(path.join(workdir, 'unrelated.txt'), 'keep');
    await commitAndPush({
      workdir, remoteUrl: url, branch: 'main', subdir, profile,
      expectedHead: res.head, message: 'noop', applyChanges: (dir) => {
        fs.writeFileSync(path.join(dir, 'plugins.json'), JSON.stringify({ plugins: [] }));
        fs.mkdirSync(path.join(dir, 'configs'), { recursive: true });
        fs.writeFileSync(path.join(dir, 'configs', 'p.json'), '{}');
      },
    });
    assert.equal(fs.existsSync(path.join(workdir, 'unrelated.txt')), true);
    assert.notEqual(seedDir, workdir);
  } finally {
    rmDir(base);
  }
});

test('safeProfileDir rejects traversal and symlinked components; raw git allows local path only at lib layer', async () => {
  const base = mkTemp('git-safe-');
  try {
    const repo = path.join(base, 'repo');
    fs.mkdirSync(repo, { recursive: true });
    assert.equal(safeProfileDir(repo, 'dsh-sync', 'desktop'), path.join(repo, 'dsh-sync', 'profiles', 'desktop'));
    assert.throws(() => safeProfileDir(repo, '../x', 'desktop'), (e) => e.code === 'unsafe-path');
    assert.throws(() => safeProfileDir(repo, 'a', '../x'), (e) => e.code === 'unsafe-path');
    fs.mkdirSync(path.join(repo, 'real'));
    fs.symlinkSync(path.join(repo, 'real'), path.join(repo, 'link'), 'junction');
    assert.throws(() => safeProfileDir(repo, 'link', 'desktop'), (e) => e.code === 'unsafe-path');
    // runGit allowFail returns non-zero instead of throwing
    const r = await runGit(['status', '--porcelain'], { cwd: base, allowFail: true });
    assert.notEqual(r.code, 0);
  } finally {
    rmDir(base);
  }
});