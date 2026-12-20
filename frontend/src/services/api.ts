const TOKEN_KEY = 'aca.token';
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY),
  set: (t: string, persist: boolean) => { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); (persist ? localStorage : sessionStorage).setItem(TOKEN_KEY, t); },
  clear: () => { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); },
};

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: { path: string; message: string }[]) { super(message); }
}
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function request<T>(method: string, url: string, body?: unknown, form?: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  const t = tokenStore.get();
  if (t) headers.authorization = `Bearer ${t}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`/api${url}`, { method, headers, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check that the API is running.');
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const e = data?.error;
    if (res.status === 401 && !url.startsWith('/auth/login') && onUnauthorized) onUnauthorized();
    throw new ApiError(res.status, e?.code || 'ERROR', e?.message || `Request failed (${res.status})`, e?.details);
  }
  return data as T;
}
const qs = (p?: Record<string, unknown>) => {
  if (!p) return '';
  const u = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '' && v !== 'all') u.set(k, String(v)); });
  const s = u.toString();
  return s ? `?${s}` : '';
};
export const api = {
  get: <T = any>(url: string, params?: Record<string, unknown>) => request<T>('GET', url + qs(params)),
  post: <T = any>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T = any>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  patch: <T = any>(url: string, body?: unknown) => request<T>('PATCH', url, body ?? {}),
  del: <T = any>(url: string) => request<T>('DELETE', url),
  upload: <T = any>(url: string, file: File, fields?: Record<string, string>) => { const f = new FormData(); Object.entries(fields || {}).forEach(([k, v]) => f.append(k, v)); f.append('file', file); return request<T>('POST', url, undefined, f); },
  uploadFields: <T = any>(url: string, fields: Record<string, string>, file?: File) => { const f = new FormData(); Object.entries(fields).forEach(([k, v]) => f.append(k, v)); if (file) f.append('file', file); return request<T>('POST', url, undefined, f); },
};
export const errMsg = (e: unknown) => (e instanceof ApiError ? (e.details?.length ? `${e.message}: ${e.details.map((d) => d.message).join(', ')}` : e.message) : e instanceof Error ? e.message : 'Something went wrong');
