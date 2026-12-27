import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSensitiveKey, isStrongSecretString, isSensitiveFilename, looksLikeEnvSecret,
  sanitizeConfig, isSecretMarker, collectSecretMarkers, escapePointerToken, isSecretDataFile,
  encryptEnvelope, decryptEnvelope, isEnvelopeLike, configAad, dataAad,
} from '../lib/secrets.js';

test('isSensitiveKey matches secrets but ignores limits/counters', () => {
  for (const key of ['apiKey', 'api_key', 'password', 'clientSecret', 'accessToken', 'refresh_token', 'token', 'pwd', 'auth', 'Authorization', 'cookie', 'privateKey', 'credential', 'passphrase']) {
    assert.equal(isSensitiveKey(key), true, key);
  }
  for (const key of ['maxTokens', 'tokenLimit', 'tokenBudget', 'tokenizer', 'tokenCount', 'model', 'baseUrl', 'apiEndpoint', 'headers', 'temperature', '']) {
    assert.equal(isSensitiveKey(key), false, key);
  }
  assert.equal(isSensitiveKey(null), false);
});

test('isStrongSecretString and env/private key patterns', () => {
  assert.equal(isStrongSecretString('sk-abcdefghijklmnopqrstuvwx'), true);
  assert.equal(isStrongSecretString('ghp_1234567890abcdefghij1234567890'), true);
  assert.equal(isStrongSecretString('AKIAABCDEFGHIJKLMNOP'), true);
  assert.equal(isStrongSecretString('Bearer abcdefghijklmnopqrstuvwxyz'), true);
  assert.equal(isStrongSecretString('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijk'), true);
  assert.equal(isStrongSecretString('-----BEGIN OPENSSH PRIVATE KEY-----'), true);
  assert.equal(isStrongSecretString('not-a-secret'), false);
  assert.equal(isStrongSecretString(123), false);
  assert.equal(looksLikeEnvSecret('OPENAI_API_KEY=abc'), true);
  assert.equal(looksLikeEnvSecret('export MY_TOKEN = x'), true);
  assert.equal(looksLikeEnvSecret('plain text'), false);
});

test('isSensitiveFilename flags env/credential/token/key files', () => {
  for (const f of ['.env', '.env.local', 'credentials.json', 'auth.json', 'cookies.txt', 'secrets.yaml', 'token.json', 'server.pem', 'private.key', 'id_rsa', 'id_ed25519.pub', 'foo.p12', 'x.keystore']) {
    assert.equal(isSensitiveFilename(f), true, f);
  }
  for (const f of ['README.md', 'config.json', 'data.txt', 'model.bin']) {
    assert.equal(isSensitiveFilename(f), false, f);
  }
  assert.equal(isSensitiveFilename('dir/.env'), true);
});

test('sanitizeConfig replaces secret keys, strong values and arrays with markers and records pointers', () => {
  const input = {
    apiKey: 'plain-key-value',
    nested: { password: 'p@ss', model: 'gpt', maxTokens: 1000 },
    list: [{ token: 'x' }, { value: 'sk-abcdefghijklmnopqrstuvwxyz' }, 42],
    headers: { authorization: 'Bearer abcdefghijklmnopqrstuvwxyz', 'x-custom': 'ok' },
    'a/b~c': { secretThing: 'v' },
    tokenLimit: 20,
  };
  const { effective, secretPaths, rawSecrets } = sanitizeConfig(input);
  assert.deepEqual(effective.apiKey, { $dshSyncSecret: true });
  assert.deepEqual(effective.nested.password, { $dshSyncSecret: true });
  assert.equal(effective.nested.model, 'gpt');
  assert.equal(effective.nested.maxTokens, 1000);
  assert.deepEqual(effective.list[0].token, { $dshSyncSecret: true });
  assert.deepEqual(effective.list[1].value, { $dshSyncSecret: true });
  assert.equal(effective.list[2], 42);
  assert.deepEqual(effective.headers.authorization, { $dshSyncSecret: true });
  assert.equal(effective.headers['x-custom'], 'ok');
  assert.equal(effective.tokenLimit, 20);
  assert.deepEqual(effective['a/b~c'].secretThing, { $dshSyncSecret: true });
  assert.deepEqual(secretPaths, [...secretPaths].sort());
  assert.equal(secretPaths.includes('/a~1b~0c/secretThing'), true);
  assert.equal(rawSecrets['/apiKey'], 'plain-key-value');
  assert.equal(rawSecrets['/nested/password'], 'p@ss');
  assert.equal(rawSecrets['/list/1/value'], 'sk-abcdefghijklmnopqrstuvwxyz');
  assert.equal(escapePointerToken('a/b~c'), 'a~1b~0c');
  assert.equal(isSecretMarker(effective.apiKey), true);
  assert.equal(isSecretMarker({ $dshSyncSecret: true, x: 1 }), false);
  assert.deepEqual(collectSecretMarkers(effective), secretPaths);
});

test('isSecretDataFile detects secret filenames, JSON secret keys, strong tokens and env text', () => {
  assert.equal(isSecretDataFile('.env', Buffer.from('A=1')), true);
  assert.equal(isSecretDataFile('auth.json', Buffer.from('{}')), true);
  assert.equal(isSecretDataFile('config.json', Buffer.from(JSON.stringify({ nested: { apiKey: 'abc' } }))), true);
  assert.equal(isSecretDataFile('config.json', Buffer.from(JSON.stringify({ model: 'x', maxTokens: 5 }))), false);
  assert.equal(isSecretDataFile('notes.txt', Buffer.from('ghp_1234567890abcdefghij1234567890')), true);
  assert.equal(isSecretDataFile('notes.txt', Buffer.from('hello world')), false);
  assert.equal(isSecretDataFile('notes.txt', Buffer.from('MY_SECRET=xyz')), true);
});

test('envelope roundtrip with AES-256-GCM and AAD binding', () => {
  const pass = 'correct horse battery staple';
  const payload = { row1: { apiKey: 'secret-value' } };
  const env = encryptEnvelope(payload, pass, configAad('@scope/plugin'));
  assert.equal(isEnvelopeLike(env), true);
  assert.equal(env.v, 1);
  assert.equal(env.alg, 'aes-256-gcm');
  assert.equal(env.kdf, 'scrypt');
  assert.equal(env.N, 16384);
  assert.equal(env.r, 8);
  assert.equal(env.p, 1);
  assert.deepEqual(decryptEnvelope(env, pass, configAad('@scope/plugin')), payload);
  assert.equal(JSON.stringify(env).includes('secret-value'), false);
  // fresh salt + iv each time
  const env2 = encryptEnvelope(payload, pass, configAad('@scope/plugin'));
  assert.notEqual(env.salt, env2.salt);
  assert.notEqual(env.iv, env2.iv);
  assert.notEqual(env.data, env2.data);
  // wrong passphrase / tampered data / wrong AAD / malformed all become bad-passphrase
  assert.throws(() => decryptEnvelope(env, 'wrong', configAad('@scope/plugin')), (e) => e.code === 'bad-passphrase');
  assert.throws(() => decryptEnvelope({ ...env, data: Buffer.from('tamper').toString('base64') }, pass, configAad('@scope/plugin')), (e) => e.code === 'bad-passphrase');
  assert.throws(() => decryptEnvelope(env, pass, dataAad('@scope/plugin')), (e) => e.code === 'bad-passphrase');
  assert.throws(() => decryptEnvelope({ ...env, N: 1 }, pass, configAad('@scope/plugin')), (e) => e.code === 'bad-passphrase');
  assert.throws(() => decryptEnvelope(null, pass, configAad('@scope/plugin')), (e) => e.code === 'bad-passphrase');
  // missing passphrase
  assert.throws(() => encryptEnvelope(payload, '', configAad('x')), (e) => e.code === 'passphrase-required');
  assert.throws(() => decryptEnvelope(env, '', configAad('@scope/plugin')), (e) => e.code === 'passphrase-required');
});