import { getState, setState } from './store.js';

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

async function request(path, options = {}) {
  const { method = 'GET', body, skipAuthRedirect = false } = options;

  const headers = {};
  const init = {
    method,
    credentials: 'same-origin',
    headers,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const res = await fetch(path, init);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    if (res.status === 401 && !skipAuthRedirect && getState().user) {
      setState({ user: null, categories: [] });
      if (unauthorizedHandler) unauthorizedHandler();
    }
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
      data?.details || []
    );
  }

  return data;
}

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const api = {
  auth: {
    me: () => request('/api/auth/me', { skipAuthRedirect: true }),
    login: (body) => request('/api/auth/login', { method: 'POST', body, skipAuthRedirect: true }),
    register: (body) => request('/api/auth/register', { method: 'POST', body, skipAuthRedirect: true }),
    logout: () => request('/api/auth/logout', { method: 'POST', skipAuthRedirect: true }),
    updateMe: (body) => request('/api/auth/me', { method: 'PATCH', body }),
  },
  categories: {
    list: () => request('/api/categories'),
    create: (body) => request('/api/categories', { method: 'POST', body }),
    remove: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),
  },
  transactions: {
    list: (params) => request(`/api/transactions${toQueryString(params)}`),
    create: (body) => request('/api/transactions', { method: 'POST', body }),
    update: (id, body) => request(`/api/transactions/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/api/transactions/${id}`, { method: 'DELETE' }),
    exportUrl: (params) => `/api/transactions/export${toQueryString(params)}`,
  },
  budgets: {
    list: (month) => request(`/api/budgets${toQueryString({ month })}`),
    upsert: (body) => request('/api/budgets', { method: 'PUT', body }),
    remove: (id) => request(`/api/budgets/${id}`, { method: 'DELETE' }),
  },
  summary: {
    get: (month) => request(`/api/summary${toQueryString({ month })}`),
  },
};
