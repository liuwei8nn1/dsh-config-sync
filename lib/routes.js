// HTTP routes under /dsh-config-sync/api: same-origin POST JSON, 16 MiB body limit, safe headers.
import { API_PREFIX, MAX_BODY_BYTES } from './constants.js';
import { SyncError, toSyncError, isPlainObject } from './util.js';

export function sameOrigin(req) {
  const headers = (req && req.headers) || {};
  const origin = headers.origin;
  const host = headers.host;
  if (typeof host !== 'string' || host === '') return false;
  // DSH Desktop (dsh-app://app) forwards API calls from its main process: it
  // has already verified the dsh-app://app origin and strips the Origin
  // header before the request reaches the host webserver. A missing Origin is
  // therefore accepted here (browsers always send Origin on cross-site POSTs,
  // and the host webserver still requires its auth cookie).
  if (origin === undefined || origin === null || origin === '') return true;
  if (typeof origin !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol === 'dsh-app:' && parsed.host === 'app') return true;
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  return parsed.host.toLowerCase() === host.toLowerCase();
}

export function sendJson(res, statusCode, payload) {
  if (res.headersSent) {
    try { res.end(); } catch { /* ignore */ }
    return;
  }
  const text = JSON.stringify(payload);
  const buf = Buffer.from(text, 'utf8');
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-length': String(buf.length),
  });
  res.end(buf);
}

export function sendError(res, err) {
  const e = toSyncError(err);
  const status = typeof e.status === 'number' ? e.status : 400;
  const error = { code: e.code, message: e.message };
  if (e.details !== undefined) error.details = e.details;
  sendJson(res, status, { ok: false, error });
}

/** Read a JSON request body with a hard byte limit. Rejects with SyncError. */
export function readJsonBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };
    const declared = req.headers && req.headers['content-length'];
    if (declared !== undefined) {
      const n = Number(declared);
      if (Number.isFinite(n) && n > limit) {
        try { req.resume(); } catch { /* ignore */ }
        reject(new SyncError('body-too-large', `请求体超过 ${limit} 字节上限。`, undefined, 413));
        return;
      }
    }
    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        chunks.length = 0;
        try { req.resume(); } catch { /* ignore */ }
        finish(reject, new SyncError('body-too-large', `请求体超过 ${limit} 字节上限。`, undefined, 413));
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', (err) => finish(reject, new SyncError('invalid-body', `读取请求体失败：${err.message}`)));
    req.on('aborted', () => finish(reject, new SyncError('invalid-body', '请求被中断。')));
    req.on('end', () => {
      if (settled) return;
      const text = Buffer.concat(chunks).toString('utf8');
      if (text.trim() === '') {
        finish(resolve, {});
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        finish(reject, new SyncError('invalid-json', '请求体不是合法的 JSON。', undefined, 400));
        return;
      }
      if (!isPlainObject(parsed)) {
        finish(reject, new SyncError('invalid-request', '请求体必须是 JSON 对象。', undefined, 400));
        return;
      }
      finish(resolve, parsed);
    });
  });
}

const ROUTES = new Set([
  'status', 'refresh', 'settings', 'selections', 'passphrase', 'diff', 'upload/preview', 'upload', 'action', 'action-log', 'apply', 'open-cache-dir',
]);

export function createHandler({ getService, logger = null }) {
  const routeHandlers = {
    status: (service) => service.status(),
    refresh: (service) => service.refresh(),
    settings: (service, body) => service.saveSettings(body),
    selections: (service, body) => service.saveSelections(body),
    passphrase: (service, body) => service.passphraseAction(body),
    diff: (service, body) => service.diff(body),
    'upload/preview': (service, body) => service.previewUpload(body),
    upload: (service, body) => service.upload(body),
    action: (service, body) => service.performAction(body),
    'action-log': (service, body) => service.actionLog(body),
    apply: (service, body) => service.applySelected(body),
    'open-cache-dir': (service) => service.openCacheDir(),
  };

  return async function handler(req, res) {
    try {
      if (req.method !== 'POST') {
        if (res && typeof res.setHeader === 'function') {
          try { res.setHeader('allow', 'POST'); } catch { /* ignore */ }
        }
        throw new SyncError('method-not-allowed', '仅支持 POST 请求。', undefined, 405);
      }
      if (!sameOrigin(req)) {
        throw new SyncError('forbidden-origin', '跨站请求被拒绝（Origin 与 Host 不一致或缺失）。', undefined, 403);
      }
      let pathname;
      try {
        pathname = new URL(req.url || '/', 'http://localhost').pathname;
      } catch {
        throw new SyncError('not-found', '无效的请求路径。', undefined, 404);
      }
      if (pathname !== API_PREFIX && !pathname.startsWith(`${API_PREFIX}/`)) {
        throw new SyncError('not-found', '接口不存在。', undefined, 404);
      }
      let route = pathname.slice(API_PREFIX.length);
      route = route.replace(/^\/+/, '').replace(/\/+$/, '');
      if (!ROUTES.has(route)) {
        throw new SyncError('not-found', '接口不存在。', undefined, 404);
      }
      const body = await readJsonBody(req);
      const service = getService();
      if (!service) throw new SyncError('service-unavailable', '同步服务尚未就绪。');
      const fn = routeHandlers[route];
      const data = await fn(service, body);
      sendJson(res, 200, { ok: true, data });
    } catch (err) {
      const e = toSyncError(err);
      try {
        if (e.code !== 'bad-passphrase') {
          logger?.warn?.(`[dsh-config-sync] ${e.code}: ${String(e.message || '').slice(0, 300)}`);
        }
      } catch { /* logging must not break responses */ }
      sendError(res, e);
    }
  };
}
