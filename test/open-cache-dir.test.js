import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mkTemp, rmDir, initProfileEnv, makePluginManager, makeConfigEditor, makeService,
} from './helpers.js';
import { SyncError } from '../lib/util.js';

test('openCacheDir opens the managed cache parent directory and ignores client paths', async (t) => {
  const tmp = mkTemp('open-cache-dir-');
  t.after(() => rmDir(tmp));
  const env = initProfileEnv(tmp);
  const opened = [];
  const svc = makeService(env, {
    pluginManager: () => makePluginManager([]),
    configEditor: () => makeConfigEditor([]),
    openDirectory: async (dir) => { opened.push(dir); },
  });
  const workdir = svc.workdir();
  assert.match(path.basename(workdir), /^repo-[0-9a-f]{8,64}$/);
  assert.equal(path.dirname(workdir), path.join(env.dshHome, 'cache-repo', 'dsh-config-sync'));

  const st = await svc.status();
  assert.equal(st.cache.path, workdir);
  assert.equal(st.cache.exists, false);

  const res = await svc.openCacheDir({ path: path.join(tmp, 'evil') });
  assert.equal(res.path, workdir);
  assert.equal(res.exists, false);
  assert.deepEqual(opened, [path.dirname(workdir)]);
  assert.equal(fs.statSync(path.dirname(workdir)).isDirectory(), true);

  fs.mkdirSync(workdir, { recursive: true });
  assert.equal(svc.cacheDirInfo().exists, true);
  assert.equal((await svc.status()).cache.exists, true);

  const second = await svc.openCacheDir();
  assert.equal(second.exists, true);
  assert.equal(opened[1], path.dirname(workdir));
});

test('openCacheDir surfaces open-cache-dir-failed when the file manager cannot start', async (t) => {
  const tmp = mkTemp('open-cache-dir-fail-');
  t.after(() => rmDir(tmp));
  const env = initProfileEnv(tmp);
  const svc = makeService(env, {
    openDirectory: async () => { throw new SyncError('open-cache-dir-failed', 'no file manager'); },
  });
  await assert.rejects(() => svc.openCacheDir(), (err) => err.code === 'open-cache-dir-failed');
});