// Thin, defensive wrapper around the git CLI (SSH-only at the settings layer; tests use local repos).
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SyncError, assertSafeGitArg, isValidBranch, truncate, isSafeRelPath, toSyncError } from './util.js';

const DEFAULT_TIMEOUT = 60_000;

function buildEnv(sshKeyPath) {
  const env = { ...process.env };
  env.GIT_TERMINAL_PROMPT = '0';
  env.LC_ALL = 'C';
  env.LANG = 'C';
  let ssh = 'ssh -o BatchMode=yes -o ConnectTimeout=15';
  if (typeof sshKeyPath === 'string' && sshKeyPath.trim() !== '') {
    const safeKey = sshKeyPath.replace(/"/g, '\\"');
    ssh += ` -i "${safeKey}" -o IdentitiesOnly=yes`;
  }
  env.GIT_SSH_COMMAND = ssh;
  // Do not inherit askpass helpers that could hang or leak.
  delete env.SSH_ASKPASS;
  delete env.GIT_ASKPASS;
  return env;
}

function cleanOutput(text) {
  if (!text) return '';
  return truncate(String(text).split(/\r?\n/).filter((line) => !/:\/\/[^/\s]+:[^@\s]+@/.test(line)).join('\n').trim(), 2000);
}

/** Map a failed git invocation to a stable error code. */
export function mapGitError(err, stderr, args) {
  const text = `${stderr || ''}\n${err && err.message ? err.message : ''}`;
  if (err && err.code === 'ENOENT') {
    return new SyncError('git-missing', '未找到 git 可执行文件，请先安装 Git 并确保它在 PATH 中。');
  }
  if (err && (err.killed || err.signal === 'SIGTERM' || err.code === 'ETIMEDOUT')) {
    return new SyncError('timeout', 'Git 操作超时，请检查网络或 SSH 配置后重试。');
  }
  if (/Permission denied \(publickey\)|Host key verification failed|Authentication failed|Could not read from remote repository|No such identity/i.test(text)) {
    return new SyncError('auth-failed', `SSH 认证失败：${cleanOutput(text)}`);
  }
  if (/Host key verification failed/i.test(text)) {
    return new SyncError('auth-failed', `SSH 主机校验失败：${cleanOutput(text)}`);
  }
  if (/Could not resolve hostname|Connection refused|Connection timed out|unable to access|Failed to connect|Network is unreachable|Could not resolve host/i.test(text)) {
    return new SyncError('network', `无法连接远程仓库：${cleanOutput(text)}`);
  }
  if (/non-fast-forward|\[rejected\]|fetch first|Updates were rejected|failed to push some refs/i.test(text)) {
    return new SyncError('remote-changed', '远程分支已变化或推送被拒绝，请刷新后重试。', { output: cleanOutput(text) }, 409);
  }
  if (/does not appear to be a git repository|repository not found|Repository not found|remote: Not Found|not found/i.test(text)) {
    return new SyncError('not-found', `远程仓库不存在或不可访问：${cleanOutput(text)}`);
  }
  if (/already exists and is not an empty directory|not a git repository/i.test(text)) {
    return new SyncError('cache-dir-invalid', `缓存目录不可用：${cleanOutput(text)}`);
  }
  return new SyncError('git-error', `Git 命令失败（${args[0] || 'git'}）：${cleanOutput(text)}`);
}

/**
 * Run git with safe defaults. Returns { stdout, stderr, code }.
 * With allowFail=true a non-zero exit is returned instead of thrown.
 */
export function runGit(args, { cwd, timeoutMs = DEFAULT_TIMEOUT, sshKeyPath = '', allowFail = false } = {}) {
  return new Promise((resolve, reject) => {
    const finalArgs = ['-c', 'core.autocrlf=false', ...args];
    const opts = {
      cwd,
      env: buildEnv(sshKeyPath),
      timeout: timeoutMs,
      maxBuffer: 32 * 1024 * 1024,
      windowsHide: true,
      encoding: 'utf8',
    };
    execFile('git', finalArgs, opts, (err, stdout, stderr) => {
      const out = typeof stdout === 'string' ? stdout : String(stdout ?? '');
      const errOut = typeof stderr === 'string' ? stderr : String(stderr ?? '');
      if (err) {
        const code = typeof err.code === 'number' ? err.code : 1;
        if (allowFail && code > 0 && typeof err.code === 'number' && !err.killed && err.code !== 'ENOENT') {
          resolve({ stdout: out, stderr: errOut, code });
          return;
        }
        reject(mapGitError(err, errOut, args));
        return;
      }
      resolve({ stdout: out, stderr: errOut, code: 0 });
    });
  });
}

export function isGitRepo(workdir) {
  try {
    // A truncated/aborted clone can leave .git without HEAD; treat that as an unusable cache.
    return fs.existsSync(path.join(workdir, '.git', 'HEAD'));
  } catch {
    return false;
  }
}

function isManagedCachePath(dir) {
  return /^repo-[0-9a-f]{8,64}$/.test(path.basename(path.resolve(dir)));
}

/** Remove a plugin-managed cache dir; surface a clear error instead of raw EPERM/internal-error. */
function removeCacheDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch (err) {
    const code = err && err.code ? err.code : 'unknown';
    throw new SyncError(
      'cache-dir-invalid',
      `无法清理本地 Git 缓存目录：${dir}（${code}）。请完全退出 DSH 或关闭占用该目录的程序后重试，也可手动删除该目录。`,
    );
  }
}

export async function ensureWorkdir(workdir) {
  await fs.promises.mkdir(path.dirname(path.resolve(workdir)), { recursive: true });
}

export async function currentHead(workdir) {
  if (!isGitRepo(workdir)) return null;
  const r = await runGit(['rev-parse', '--verify', '--quiet', 'HEAD'], { cwd: workdir, allowFail: true });
  const sha = r.stdout.trim();
  return r.code === 0 && /^[0-9a-f]{7,64}$/.test(sha) ? sha : null;
}

export async function remoteBranchHead(workdir, branch) {
  if (!isGitRepo(workdir)) return null;
  const r = await runGit(['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${branch}`], { cwd: workdir, allowFail: true });
  const sha = r.stdout.trim();
  return r.code === 0 && /^[0-9a-f]{7,64}$/.test(sha) ? sha : null;
}

export async function getOriginUrl(workdir) {
  if (!isGitRepo(workdir)) return null;
  const r = await runGit(['config', '--get', 'remote.origin.url'], { cwd: workdir, allowFail: true });
  return r.code === 0 ? r.stdout.trim() : null;
}

function pendingUploadPath(cwd) {
  return path.join(cwd, '.git', 'dsh-pending-upload.json');
}

export function hasPendingUpload(cwd) {
  return fs.existsSync(pendingUploadPath(cwd));
}

/**
 * Clone (if needed), configure origin, fetch and force-checkout the configured branch.
 * Never removes unrelated untracked files.
 * Returns { head, remoteHead, branch, cloned }.
 */
export async function syncFromRemote({ workdir, remoteUrl, branch, subdir, profileName, sshKeyPath = '', timeoutMs = DEFAULT_TIMEOUT }) {
  assertSafeGitArg(remoteUrl);
  if (!isValidBranch(branch)) throw new SyncError('invalid-settings', `非法分支名：${String(branch)}`);
  const cwd = path.resolve(workdir);
  let cloned = false;
  if (!isGitRepo(cwd)) {
    if (fs.existsSync(cwd) && isManagedCachePath(cwd)) {
      // A failed/aborted clone can leave a partial checkout behind; clear our own cache before re-cloning.
      removeCacheDir(cwd);
    }
    await ensureWorkdir(cwd);
    // Clone into an empty directory; if the directory exists and is non-empty git reports an error.
    await runGit(['clone', remoteUrl, cwd], { cwd: path.dirname(cwd), timeoutMs, sshKeyPath });
    cloned = true;
    await runGit(['config', 'core.autocrlf', 'false'], { cwd, timeoutMs });
    await runGit(['config', 'core.longpaths', 'true'], { cwd, timeoutMs });
  } else {
    const origin = await getOriginUrl(cwd);
    if (origin !== remoteUrl) {
      // Remote target changed: discard the cached clone so old commits/files cannot leak into the new repo.
      // `cwd` must be a plugin-managed cache directory (see ConfigSyncService.workdir), never a user directory.
      removeCacheDir(cwd);
      await ensureWorkdir(cwd);
      await runGit(['clone', remoteUrl, cwd], { cwd: path.dirname(cwd), timeoutMs, sshKeyPath });
      cloned = true;
      await runGit(['config', 'core.autocrlf', 'false'], { cwd, timeoutMs });
      await runGit(['config', 'core.longpaths', 'true'], { cwd, timeoutMs });
    } else {
      await runGit(['fetch', '--prune', 'origin'], { cwd, timeoutMs, sshKeyPath });
    }
  }
  const remoteHead = await remoteBranchHead(cwd, branch);
  // Interrupted uploads can leave untracked files even after checkout -f.
  // Discard only the managed profile that was being rewritten.
  const recovering = hasPendingUpload(cwd);
  if (recovering) {
    // The service has one checkout per target. A truncated marker is still a valid
    // signal to restore that target. Only standalone callers need the saved path.
    if (!subdir || !profileName) {
      ({ subdir, profileName } = JSON.parse(fs.readFileSync(pendingUploadPath(cwd), 'utf8')));
    }
    const dir = safeProfileDir(cwd, subdir, profileName, { recover: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (remoteHead) {
    await runGit(['checkout', '-f', '-B', branch, `origin/${branch}`], { cwd, timeoutMs });
  } else {
    // Remote branch does not exist yet: start from an empty orphan branch instead of inheriting the
    // previously checked-out branch's files (e.g. after switching branch or a fresh clone's default branch).
    // Renaming an unborn branch onto a previous failed commit can reattach it.
    // Clear only this cache's stale local ref and point HEAD at the unborn branch.
    const ref = 'refs/heads/' + branch;
    await runGit(['rm', '-rf', '--ignore-unmatch', '-q', '.'], { cwd, timeoutMs });
    await runGit(['update-ref', '--no-deref', '-d', ref], { cwd, timeoutMs });
    await runGit(['symbolic-ref', 'HEAD', ref], { cwd, timeoutMs });
  }
  const head = await currentHead(cwd);
  if (head !== remoteHead) throw new SyncError('git-error', '缓存提交与远程分支不一致，请重新拉取。');
  if (recovering) {
    safeProfileDir(cwd, subdir, profileName);
    fs.unlinkSync(pendingUploadPath(cwd));
  }
  return { head, remoteHead, branch, cloned };
}

/** Verify no existing component of `target` under repoRoot is a symlink; returns resolved target. */
export function safeProfileDir(repoRoot, subdir, profileName, { recover = false } = {}) {
  const root = path.resolve(repoRoot);
  if (!isSafeRelPath(subdir)) throw new SyncError('unsafe-path', '非法 subdir');
  if (typeof profileName !== 'string' || !/^[A-Za-z0-9._@-]+$/.test(profileName) || profileName === '.' || profileName === '..') {
    throw new SyncError('unsafe-path', `非法 profile 名称：${String(profileName)}`);
  }
  const relParts = [...subdir.split('/'), 'profiles', profileName];
  const target = path.resolve(root, ...relParts);
  const rel = path.relative(root, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new SyncError('unsafe-path', '路径超出仓库目录');
  // Reject symlink traversal through existing components.
  let current = root;
  for (const part of relParts) {
    current = path.join(current, part);
    let st;
    try {
      st = fs.lstatSync(current);
    } catch (err) {
      if (err && err.code === 'ENOENT') break;
      throw err;
    }
    if (st.isSymbolicLink()) {
      if (recover) {
        // Unlink only the junction/link itself. Checkout will restore the tracked directory.
        fs.unlinkSync(current);
        break;
      }
      throw new SyncError('unsafe-path', `仓库路径包含符号链接：${relParts.join('/')}`);
    }
  }
  return target;
}

/**
 * Reset the managed profile directory, let `applyChanges(profileDir)` write new contents,
 * commit only `<subdir>/profiles/<profile>` and push to the configured branch.
 * Rejects with remote-changed when the remote head no longer matches expectedHead.
 */
export async function commitAndPush({
  workdir,
  remoteUrl,
  branch,
  subdir,
  profile,
  profileName = profile,
  sshKeyPath = '',
  timeoutMs = DEFAULT_TIMEOUT,
  expectedHead,
  message,
  authorName = 'dsh-config-sync',
  authorEmail = 'dsh-config-sync@localhost',
  applyChanges,
}) {
  assertSafeGitArg(remoteUrl);
  if (!isValidBranch(branch)) throw new SyncError('invalid-settings', `非法分支名：${String(branch)}`);
  const cwd = path.resolve(workdir);
  const sync = await syncFromRemote({ workdir: cwd, remoteUrl, branch, subdir, profileName, sshKeyPath, timeoutMs });
  const actualRemoteHead = sync.remoteHead ?? null;
  if (expectedHead !== undefined && (expectedHead ?? null) !== actualRemoteHead) {
    throw new SyncError('remote-changed', '远程分支在你预览之后已发生变化，请刷新并重新上传。', {
      expectedHead: expectedHead ?? null,
      actualHead: actualRemoteHead,
    }, 409);
  }
  const profileDir = safeProfileDir(cwd, subdir, profileName);
  const relProfile = `${subdir}/profiles/${profileName}`;
  // Keep the checkout unavailable across failures and restarts until a successful fetch/checkout.
  fs.writeFileSync(pendingUploadPath(cwd), JSON.stringify({ subdir, profileName }), { flag: 'wx' });
  try {
    const st = fs.lstatSync(profileDir);
    if (st.isSymbolicLink()) throw new SyncError('unsafe-path', 'profile 目录是符号链接');
    fs.rmSync(profileDir, { recursive: true, force: true });
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw toSyncError(err);
  }
  fs.mkdirSync(profileDir, { recursive: true });
  await applyChanges(profileDir);
  // Re-check after write: must not have become a symlink.
  const after = fs.lstatSync(profileDir);
  if (after.isSymbolicLink() || !after.isDirectory()) throw new SyncError('unsafe-path', 'profile 目录异常');

  await runGit(['add', '--', relProfile], { cwd, timeoutMs });
  const staged = await runGit(['diff', '--cached', '--name-only', '--', relProfile], { cwd, timeoutMs });
  if (staged.stdout.trim() === '') {
    const head = await currentHead(cwd);
    fs.unlinkSync(pendingUploadPath(cwd));
    return { noChanges: true, head, commit: head, branch };
  }
  const hasHead = (await currentHead(cwd)) !== null;
  const commitArgs = ['-c', `user.name=${authorName}`, '-c', `user.email=${authorEmail}`, 'commit', '-m', message];
  if (hasHead) commitArgs.push('--', relProfile);
  await runGit(commitArgs, { cwd, timeoutMs });
  const newHead = await currentHead(cwd);
  try {
    await runGit(['push', 'origin', `HEAD:refs/heads/${branch}`], { cwd, timeoutMs, sshKeyPath });
  } catch (err) {
    const e = toSyncError(err);
    if (e.code === 'git-error') throw new SyncError('remote-changed', '推送被拒绝，请刷新远程后重试。', { output: e.message }, 409);
    throw e;
  }
  fs.unlinkSync(pendingUploadPath(cwd));
  return { noChanges: false, head: newHead, commit: newHead, branch };
}
