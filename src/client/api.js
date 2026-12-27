// Fetch wrapper for /dsh-config-sync/api.
export const API_PREFIX = '/dsh-config-sync/api';

export class ApiError extends Error {
  constructor(code, message, details, status) {
    super(message || code || 'request failed');
    this.name = 'ApiError';
    this.code = code || 'error';
    this.details = details;
    this.status = status;
  }
}

export async function api(route, payload = {}) {
  let url;
  try {
    url = new URL(`${API_PREFIX}/${route}`, document.baseURI);
  } catch {
    url = `${API_PREFIX}/${route}`;
  }
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload ?? {}),
      credentials: 'same-origin',
    });
  } catch (e) {
    throw new ApiError('network', (e && e.message) || 'network error', undefined, 0);
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (!json || typeof json !== 'object') {
    throw new ApiError('bad-response', `HTTP ${res.status}`, undefined, res.status);
  }
  if (json.ok !== true) {
    const err = json.error || {};
    throw new ApiError(err.code || 'error', err.message || `HTTP ${res.status}`, err.details, res.status);
  }
  return json.data;
}
