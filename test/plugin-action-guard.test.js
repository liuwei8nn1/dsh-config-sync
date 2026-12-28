import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { ConfigSyncService } from '../lib/service.js';
import { DEFAULT_SETTINGS } from '../lib/constants.js';
import { mkTemp, rmDir } from './helpers.js';

function makeService(t, pm, extra = {}) {
  const home = mkTemp('dsh-sync-plugin-guard-');
  t.after(() => rmDir(home));
  const profileContext = { name: 'desktop', home, dir: `${home}/desktop` };
  const svc = new ConfigSyncService({
    profileContext,
    settings: { ...DEFAULT_SETTINGS },
    getPluginManager: () => pm,
    getConfigEditor: () => ({}),
    ...extra,
  });
  svc.readRemote = () => ({
    exists: true,
    plugins: [{ name: 'p', version: '1.0.0', spec: 'p@1.0.0', enabled: true, sourceKind: 'registry' }],
  });
  return svc;
}

test('stuck plugin install times out, blocks another plugin action and asks the manager to cancel', async (t) => {
  const cancelled = [];
  let finishInstall;
  let installCalls = 0;
  const pm = {
    installBundle: () => {
      installCalls += 1;
      if (installCalls === 1) return new Promise((resolve) => { finishInstall = resolve; });
      return Promise.resolve({ application: 'failed', error: { message: 'second install ran' } });
    },
    cancelInstall: async (requestId) => { cancelled.push(requestId); return { status: 'cancelled' }; },
  };
  const svc = makeService(t, pm, { pluginActionTimeoutMs: 60 });
  await assert.rejects(
    svc.performAction({ action: 'install', plugin: 'p', requestId: 'req-timeout-01' }),
    (e) => e.code === 'action-timeout' && e.status === 504,
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(cancelled, ['req-timeout-01']);
  assert.equal(svc.pluginMutex.locked, false);
  await assert.rejects(
    svc.performAction({ action: 'install', plugin: 'p', requestId: 'req-after-timeout' }),
    (e) => e.code === 'plugin-action-pending' && /仍未结束/.test(e.message),
  );
  assert.equal(installCalls, 1);

  // 原任务结束后拦截解除，新操作真正执行到 installBundle（而非再被 plugin-action-pending 拒绝）。
  finishInstall({ application: 'failed', error: { message: 'settled after timeout' } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(svc.timedOutPluginAction, null);
  await assert.rejects(
    svc.performAction({ action: 'install', plugin: 'p', requestId: 'req-resumed' }),
    (e) => e.code === 'install-failed' && /second install ran/.test(e.message),
  );
  assert.equal(installCalls, 2);
});

test('already-installed is reported as a profile inconsistency when the bundle is not actually listed', async (t) => {
  const pmBase = {
    installBundle: async () => ({ application: 'failed', error: { code: 'already-installed', message: 'p is already installed' } }),
  };
  const broken = makeService(t, { ...pmBase, listBundles: async () => [] });
  await assert.rejects(
    broken.performAction({ action: 'install', plugin: 'p', requestId: 'req-broken-0001' }),
    (e) => e.code === 'plugin-state-inconsistent' && /dsh plugin install/.test(e.message),
  );
  const healthy = makeService(t, {
    ...pmBase,
    listBundles: async () => [{ name: 'p', installed: true, availability: 'profile', enabled: false }],
  });
  await assert.rejects(
    healthy.performAction({ action: 'install', plugin: 'p', requestId: 'req-healthy-0001' }),
    (e) => e.code === 'already-installed',
  );
});

test('failed install returns captured command/output details and exposes live action-log while running', async (t) => {
  const emitter = new EventEmitter();
  const argv = ['pnpm', 'add', 'p@1.0.0', '--save-exact', '--registry=https://registry.npmjs.org/'];
  const diagnostic = 'Progress: resolved 1\nERR_PNPM_NO_MATCHING_VERSION No matching version\n';
  const pm = {
    ownerContext: {
      on: (event, listener) => {
        emitter.on(event, listener);
        return () => emitter.off(event, listener);
      },
    },
    installBundle: async (spec, options) => {
      emitter.emit('plugin-manager/install-log', {
        requestId: options.requestId, jobId: 'job-1', argv, cwd: '/profile', stream: 'stdout', text: 'Progress: resolved 1\n',
      });
      const live = svc.actionLog({ requestId: options.requestId });
      assert.match(live.details.commands[0], /pnpm add p@1\.0\.0 --save-exact/);
      emitter.emit('plugin-manager/install-log', {
        requestId: options.requestId, jobId: 'job-1', argv, cwd: '/profile', stream: 'stderr', text: 'ERR_PNPM_NO_MATCHING_VERSION No matching version\n', exitCode: 1,
      });
      return {
        application: 'failed',
        error: { code: 'operation-error', diagnostic },
        packageResult: { exitCode: 1, output: diagnostic, logPath: '/profile/.plugin-manager/logs/operation-x/pnpm.log', truncated: false },
        registries: ['https://registry.npmjs.org/'],
      };
    },
  };
  const svc = makeService(t, pm);
  await assert.rejects(
    svc.performAction({ action: 'install', plugin: 'p', requestId: 'req-detail-0001' }),
    (err) => {
      assert.equal(err.code, 'operation-error');
      assert.match(err.message, /ERR_PNPM_NO_MATCHING_VERSION/);
      const details = err.details?.result?.details;
      assert.ok(details);
      assert.equal(details.commands.length, 1);
      assert.match(details.commands[0], /pnpm add p@1\.0\.0 --save-exact --registry=https:\/\/registry\.npmjs\.org\//);
      assert.match(details.output, /ERR_PNPM_NO_MATCHING_VERSION/);
      assert.equal(details.logPath, '/profile/.plugin-manager/logs/operation-x/pnpm.log');
      assert.equal(details.exitCode, 1);
      return true;
    },
  );
  assert.equal(svc.pluginActionLogs.size, 0);
});

test('a running plugin install does not block sync mutex or cancel-install', async (t) => {
  const pm = {
    installBundle: () => new Promise(() => {}),
    cancelInstall: async (requestId) => ({ status: requestId === 'req-busy-0001' ? 'cancelled' : 'not-running' }),
  };
  const svc = makeService(t, pm, { pluginActionTimeoutMs: 120 });
  const running = svc.performAction({ action: 'install', plugin: 'p', requestId: 'req-busy-0001' });
  running.catch(() => {});
  assert.equal(svc.pluginMutex.locked, true);
  assert.equal(svc.mutex.locked, false); // config/data sync lock stays free
  const cancelled = await svc.performAction({ action: 'cancel-install', requestId: 'req-busy-0001' });
  assert.deepEqual(cancelled, { requestId: 'req-busy-0001', status: 'cancelled' });
  // A second plugin action is rejected immediately while the first holds the plugin lock.
  await assert.rejects(
    svc.performAction({ action: 'install', plugin: 'p', requestId: 'req-other-0001' }),
    (e) => e.code === 'busy',
  );
  await assert.rejects(running, (e) => e.code === 'action-timeout');
});

test('cancel-install validates requestId and plugin manager capability', async (t) => {
  const svc = makeService(t, {});
  await assert.rejects(svc.performAction({ action: 'cancel-install', requestId: '' }), (e) => e.code === 'invalid-request');
  await assert.rejects(svc.performAction({ action: 'cancel-install', requestId: 'req-valid-1234' }), (e) => e.code === 'plugin-manager-unavailable');
});

test('resolve-version upgrade-apply shares the plugin-manager lock', async (t) => {
  const svc = makeService(t, {});
  svc.pluginMutex.locked = true;
  try {
    await assert.rejects(
      svc.performAction({ action: 'resolve-version', plugin: 'p', decision: 'upgrade-apply' }),
      (e) => e.code === 'busy',
    );
  } finally {
    svc.pluginMutex.locked = false;
  }
});
