// Shared test helpers: temp dirs, local git remotes, fake DSH plugin manager/config editor.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ConfigSyncService } from '../lib/service.js';

export function mkTemp(prefix = 'dsh-sync-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function rmDir(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
}

export function git(args, cwd, opts = {}) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: opts.inherit ? 'inherit' : 'pipe',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      GIT_CONFIG_NOSYSTEM: '1',
    },
  });
}

/** Create a bare repository with an initial commit on `main`. Returns { remoteDir, url, seedDir }. */
export function initBareRemote(baseDir) {
  const remoteDir = path.join(baseDir, 'remote.git');
  const seedDir = path.join(baseDir, 'seed');
  fs.mkdirSync(remoteDir, { recursive: true });
  git(['init', '--bare', '--initial-branch=main', remoteDir], baseDir);
  fs.mkdirSync(seedDir, { recursive: true });
  git(['init', '--initial-branch=main'], seedDir);
  fs.writeFileSync(path.join(seedDir, 'README.md'), 'seed\n');
  git(['add', 'README.md'], seedDir);
  git(['commit', '-m', 'init'], seedDir);
  git(['remote', 'add', 'origin', remoteDir], seedDir);
  git(['push', '-u', 'origin', 'main'], seedDir);
  return { remoteDir, seedDir, url: remoteDir };
}

/** Create a profile dir + ~/.dsh home layout under a temp base. */
export function initProfileEnv(baseDir, name = 'desktop') {
  const dshHome = path.join(baseDir, 'dsh-home');
  const profileDir = path.join(dshHome, 'profiles', name);
  fs.mkdirSync(profileDir, { recursive: true });
  fs.writeFileSync(path.join(profileDir, 'package.json'), JSON.stringify({
    name: `dsh-profile-${name}`,
    dependencies: { '@deepseek-ai/dsh': '0.4.0-rc.1' },
  }));
  return {
    dshHome,
    profileDir,
    profileContext: { name, home: dshHome, dir: profileDir },
    ownDataDir: path.join(dshHome, 'dsh-config-sync'),
  };
}

export function makePluginManager(bundles = [], handlers = {}) {
  const calls = [];
  const state = bundles.map((b) => ({ ...b }));
  const manager = {
    calls,
    state,
    async listBundles() { return state.map((b) => ({ ...b })); },
    async installBundle(spec, options) {
      calls.push({ fn: 'installBundle', spec, options });
      if (handlers.installBundle) return handlers.installBundle(spec, options, state);
      return { ok: true, application: 'applied', target: spec };
    },
    async updateBundle(name, version, options) {
      calls.push({ fn: 'updateBundle', name, version, options });
      if (handlers.updateBundle) return handlers.updateBundle(name, version, options, state);
      return { ok: true, from: '0.0.1', to: version, result: { ok: true, application: 'applied', target: name, version } };
    },
    async removeBundle(name) {
      calls.push({ fn: 'removeBundle', name });
      if (handlers.removeBundle) return handlers.removeBundle(name, state);
      return { ok: true, application: 'applied', target: name };
    },
    async setBundleEnabled(name, enabled) {
      calls.push({ fn: 'setBundleEnabled', name, enabled });
      if (handlers.setBundleEnabled) return handlers.setBundleEnabled(name, enabled, state);
      return { ok: true, application: 'applied', target: name };
    },
  };
  return manager;
}

/** Minimal configEditor whose rows keep `override`/`inherited`. */
export function makeConfigEditor(rows = [], handlers = {}) {
  const calls = [];
  const editor = {
    rows,
    calls,
    async configuration() { return rows; },
    async editRow(entry, compute) {
      calls.push({ fn: 'editRow', id: entry?.options?.id });
      if (handlers.editRow) return handlers.editRow(entry, compute, rows);
      const row = rows.find((r) => r.entry === entry);
      if (!row) throw new Error('row not found');
      const base = row.override && Object.keys(row.override).length > 0 ? row.override : row.inherited;
      const next = compute(base, row.inherited || {});
      row.override = next;
      return next;
    },
  };
  return editor;
}

export function makeService(env, opts = {}) {
  const settings = {
    gitUrl: opts.gitUrl || 'git@example.invalid:test/sync.git',
    branch: 'main',
    subdir: 'dsh-sync',
    sshKeyPath: '',
    cacheDir: opts.cacheDir || path.join(env.dshHome, 'cache-repo'),
    syncSecrets: false,
    ...(opts.settings || {}),
  };
  return new ConfigSyncService({
    profileContext: env.profileContext,
    settings,
    getPluginManager: opts.pluginManager || (() => undefined),
    getConfigEditor: opts.configEditor || (() => undefined),
    saveSettings: opts.saveSettings || null,
    now: opts.now || (() => Date.UTC(2026, 0, 2, 3, 4, 5)),
    hostname: 'test-host',
    openDirectory: opts.openDirectory || (async () => {}),
  });
}

/** Build a bundle record as returned by pluginManager.listBundles(). */
export function bundle(name, version, extra = {}) {
  return {
    name,
    version,
    installed: true,
    availability: 'profile',
    official: false,
    enabled: true,
    removable: true,
    source: `registry:${name}`,
    update: 'registry',
    rows: [],
    overrides: [],
    ...extra,
  };
}

/** Write a row + override config for a plugin. */
export function addConfigRow(rows, { id, moduleName, override = {}, inherited = {} }) {
  const row = {
    entry: { options: { id, name: moduleName } },
    override,
    inherited,
  };
  rows.push(row);
  return row;
}