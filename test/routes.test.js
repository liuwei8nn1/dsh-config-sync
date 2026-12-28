import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createHandler, sameOrigin } from '../lib/routes.js';
import { SyncError } from '../lib/util.js';
import { API_PREFIX } from '../lib/constants.js';

function makeReq({ method = 'POST', url = `${API_PREFIX}/status`, body, headers = {} } = {}) {
  const chunks = body === undefined ? [] : [Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))];
  const req = Readable.from(chunks);
  req.method = method;
  req.url = url;
  req.headers = { host: '127.0.0.1:4096', origin: 'http://127.0.0.1:4096', ...headers };
  return req;
}

function makeRes() {
  const res = {
    headersSent: false,
    statusCode: null,
    headers: null,
    extraHeaders: {},
    body: null,
    setHeader(k, v) { this.extraHeaders[String(k).toLowerCase()] = v; },
    writeHead(code, headers) { this.statusCode = code; this.headers = { ...this.extraHeaders, ...headers }; this.headersSent = true; },
    end(buf) { this.body = buf ? JSON.parse(Buffer.from(buf).toString('utf8')) : null; },
  };
  return res;
}

async function call(handler, opts) {
  const req = makeReq(opts);
  const res = makeRes();
  await handler(req, res);
  return res;
}

test('sameOrigin accepts a matching http(s)/dsh-app origin or no origin (desktop-forwarded)', () => {
  assert.equal(sameOrigin({ headers: { origin: 'http://localhost:1', host: 'localhost:1' } }), true);
  assert.equal(sameOrigin({ headers: { origin: 'https://a.com', host: 'A.COM' } }), true);
  assert.equal(sameOrigin({ headers: { origin: 'dsh-app://app', host: '127.0.0.1:4096' } }), true);
  // The desktop host strips Origin before forwarding; browsers always send it on cross-site POSTs.
  assert.equal(sameOrigin({ headers: { host: 'a' } }), true);
  assert.equal(sameOrigin({ headers: { origin: '', host: 'a' } }), true);
  assert.equal(sameOrigin({ headers: { origin: 'https://evil.com', host: 'a.com' } }), false);
  assert.equal(sameOrigin({ headers: { origin: 'null', host: 'a.com' } }), false);
  assert.equal(sameOrigin({ headers: { origin: 'file://a', host: 'a' } }), false);
  assert.equal(sameOrigin({ headers: { origin: 'dsh-app://evil', host: 'app' } }), false);
  assert.equal(sameOrigin({ headers: {} }), false);
});

test('routes: method, origin, path and body validation', async () => {
  const service = { status: async () => ({ ok: true }), saveSettings: async (b) => ({ got: b }), openCacheDir: async () => ({ path: 'cache' }) };
  const handler = createHandler({ getService: () => service });

  const ok = await call(handler, { body: {} });
  assert.equal(ok.statusCode, 200);
  assert.deepEqual(ok.body, { ok: true, data: { ok: true } });
  assert.equal(ok.headers['cache-control'], 'no-store');
  assert.equal(ok.headers['x-content-type-options'], 'nosniff');
  assert.equal(ok.headers['content-type'], 'application/json; charset=utf-8');

  const get = await call(handler, { method: 'GET' });
  assert.equal(get.statusCode, 405);
  assert.equal(get.headers.allow, 'POST');
  assert.equal(get.body.error.code, 'method-not-allowed');

  const cross = await call(handler, { headers: { origin: 'http://evil.example' } });
  assert.equal(cross.statusCode, 403);
  assert.equal(cross.body.error.code, 'forbidden-origin');

  const noOrigin = await call(handler, { headers: { origin: '' } });
  assert.equal(noOrigin.statusCode, 200);

  const wrongPath = await call(handler, { url: '/other/api/status' });
  assert.equal(wrongPath.statusCode, 404);
  assert.equal(wrongPath.body.error.code, 'not-found');

  const unknown = await call(handler, { url: `${API_PREFIX}/nope` });
  assert.equal(unknown.statusCode, 404);

  const badJson = await call(handler, { body: '{bad' });
  assert.equal(badJson.statusCode, 400);
  assert.equal(badJson.body.error.code, 'invalid-json');

  const arrayBody = await call(handler, { body: '[1,2]' });
  assert.equal(arrayBody.statusCode, 400);
  assert.equal(arrayBody.body.error.code, 'invalid-request');

  const tooLargeDeclared = await call(handler, { body: '{}', headers: { 'content-length': String(20 * 1024 * 1024) } });
  assert.equal(tooLargeDeclared.statusCode, 413);
  assert.equal(tooLargeDeclared.body.error.code, 'body-too-large');

  const settings = await call(handler, { url: `${API_PREFIX}/settings`, body: { settings: { branch: 'x' } } });
  assert.equal(settings.statusCode, 200);
  assert.deepEqual(settings.body.data, { got: { settings: { branch: 'x' } } });

  // trailing slash and leading duplicate slashes are normalized
  const slash = await call(handler, { url: `${API_PREFIX}/status/` });
  assert.equal(slash.statusCode, 200);

  const openCache = await call(handler, { url: `${API_PREFIX}/open-cache-dir`, body: { path: 'C:/evil' } });
  assert.equal(openCache.statusCode, 200);
  assert.deepEqual(openCache.body.data, { path: 'cache' });
});

test('routes: errors map to HTTP status and service errors are sanitized', async () => {
  let calls = 0;
  const handler = createHandler({
    getService: () => {
      calls += 1;
      if (calls === 1) return null;
      return {
        status: async () => { throw new SyncError('busy', 'busy now', { x: 1 }, 409); },
        diff: async () => { throw new SyncError('bad-passphrase', 'wrong pass'); },
        refresh: async () => { throw new Error('plain failure'); },
      };
    },
  });
  const noSvc = await call(handler, { body: {} });
  assert.equal(noSvc.statusCode, 400);
  assert.equal(noSvc.body.error.code, 'service-unavailable');

  const busy = await call(handler, { body: {} });
  assert.equal(busy.statusCode, 409);
  assert.deepEqual(busy.body, { ok: false, error: { code: 'busy', message: 'busy now', details: { x: 1 } } });

  const badPass = await call(handler, { url: `${API_PREFIX}/diff`, body: { plugin: 'p' } });
  assert.equal(badPass.statusCode, 400);
  assert.equal(badPass.body.error.code, 'bad-passphrase');

  const plain = await call(handler, { url: `${API_PREFIX}/refresh`, body: {} });
  assert.equal(plain.statusCode, 400);
  assert.equal(plain.body.error.code, 'internal-error');
});

test('routes: readJsonBody treats empty body as {}', async () => {
  const handler = createHandler({ getService: () => ({ saveSettings: async (body) => body }) });
  const res = await call(handler, { url: `${API_PREFIX}/settings`, body: undefined });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data, {});
});