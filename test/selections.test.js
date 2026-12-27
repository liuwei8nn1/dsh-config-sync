import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mkTemp, rmDir, initProfileEnv, makePluginManager, makeConfigEditor, makeService } from './helpers.js';
import {
  readSelections, writeSelections, cleanSelectionMap, readStoredPassphrase, writeStoredPassphrase,
} from '../lib/store.js';

test('cleanSelectionMap keeps only true config/data flags and never stores data for setting sources', () => {
  const out = cleanSelectionMap({
    'foo': { config: true, data: true },
    'bar': { config: false, data: true },
    'source:builtin': { config: true, data: true },
    'junk': null,
    '': { config: true },
  });
  assert.deepEqual(out, {
    foo: { config: true, data: true },
    bar: { data: true },
    'source:builtin': { config: true },
  });
});

test('writeSelections/readSelections roundtrip scopes per profile and preserve the other profile/scope', () => {
  const base = mkTemp('selections-store-');
  try {
    const stateDir = path.join(base, 'state');
    assert.deepEqual(readSelections(stateDir, 'desktop'), { apply: {}, upload: {} });

    writeSelections(stateDir, 'desktop', 'apply', { 'p1': { config: true }, 'source:builtin': { config: true } });
    writeSelections(stateDir, 'desktop', 'upload', { 'p2': { data: true } });
    writeSelections(stateDir, 'work', 'apply', { 'p3': { config: true, data: true } });
    // Saving one scope must not erase the other scope.
    writeSelections(stateDir, 'desktop', 'apply', { 'p1': { data: true } });

    assert.deepEqual(readSelections(stateDir, 'desktop'), {
      apply: { 'p1': { data: true } },
      upload: { 'p2': { data: true } },
    });
    assert.deepEqual(readSelections(stateDir, 'work'), {
      apply: { 'p3': { config: true, data: true } },
      upload: {},
    });
    assert.throws(() => writeSelections(stateDir, 'desktop', 'bogus', {}), (e) => e.code === 'invalid-request');
  } finally {
    rmDir(base);
  }
});

test('service saveSelections persists apply/upload picks and returns them in status', async () => {
  const base = mkTemp('selections-svc-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const rows = [];
    makeConfigEditor(rows);
    const svc = makeService(env, {
      pluginManager: () => makePluginManager([]),
      configEditor: () => makeConfigEditor(rows),
    });
    const before = await svc.status();
    assert.deepEqual(before.selections, { apply: {}, upload: {} });

    const saved = await svc.saveSelections({
      scope: 'apply',
      selections: { 'p1': { config: true, data: false }, 'source:builtin': { config: true, data: true } },
    });
    assert.deepEqual(saved, { scope: 'apply', selections: { p1: { config: true }, 'source:builtin': { config: true } } });
    await svc.saveSelections({ scope: 'upload', selections: { 'p2': { data: true } } });

    const after = await svc.status();
    assert.deepEqual(after.selections, {
      apply: { p1: { config: true }, 'source:builtin': { config: true } },
      upload: { p2: { data: true } },
    });

    await assert.rejects(() => svc.saveSelections({ scope: 'nope', selections: {} }), (e) => e.code === 'invalid-request');
    await assert.rejects(() => svc.saveSelections({ scope: 'apply', selections: null }), (e) => e.code === 'invalid-request');
  } finally {
    rmDir(base);
  }
});

test('stored passphrase is local-only, clears with empty string, and is not exposed in status', async () => {
  const base = mkTemp('passphrase-store-');
  try {
    const env = initProfileEnv(path.join(base, 'env'));
    const stateDir = path.join(env.dshHome, 'dsh-config-sync', 'state');
    assert.equal(readStoredPassphrase(stateDir), '');

    writeStoredPassphrase(stateDir, 's3cret-pass');
    assert.equal(readStoredPassphrase(stateDir), 's3cret-pass');
    const passFile = path.join(stateDir, 'passphrase.json');
    assert.equal(fs.existsSync(passFile), true);

    const rows = [];
    const svc = makeService(env, {
      pluginManager: () => makePluginManager([]),
      configEditor: () => makeConfigEditor(rows),
    });
    assert.deepEqual(await svc.passphraseAction({ action: 'get' }), { passphrase: 's3cret-pass' });
    const st = await svc.status();
    assert.equal(JSON.stringify(st).includes('s3cret-pass'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(st.settings, 'passphrase'), false);

    // A fresh service instance (plugin restart / DSH restart) restores the saved passphrase.
    const svc2 = makeService(env, {
      pluginManager: () => makePluginManager([]),
      configEditor: () => makeConfigEditor(rows),
    });
    assert.deepEqual(await svc2.passphraseAction({ action: 'get' }), { passphrase: 's3cret-pass' });

    assert.deepEqual(await svc2.passphraseAction({ action: 'set', passphrase: '' }), { passphraseSet: false });
    assert.equal(fs.existsSync(passFile), false);
    assert.deepEqual(await svc2.passphraseAction({ action: 'get' }), { passphrase: '' });
    assert.deepEqual(await svc2.passphraseAction({ action: 'clear' }), { passphraseSet: false });
    await assert.rejects(() => svc2.passphraseAction({ action: 'bogus' }), (e) => e.code === 'invalid-request');

    // Corrupt local file is treated as unset instead of crashing startup.
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(passFile, '{bad json');
    assert.equal(readStoredPassphrase(stateDir), '');
  } finally {
    rmDir(base);
  }
});