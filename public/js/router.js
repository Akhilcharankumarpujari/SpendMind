import { getState } from './store.js';

const routes = new Map();
let currentRender = null;
let initialized = false;

export function registerRoute(path, handler) {
  routes.set(path, handler);
}

export function setRouteRenderer(fn) {
  currentRender = fn;
}

export function getCurrentPath() {
  return window.location.pathname || '/';
}

export function navigate(path, { replace = false } = {}) {
  const target = path.startsWith('/') ? path : `/${path}`;
  if (window.location.pathname !== target) {
    if (replace) {
      window.history.replaceState({}, '', target);
    } else {
      window.history.pushState({}, '', target);
    }
  }
  resolveRoute();
}

export function resolveRoute() {
  const { user } = getState();
  let path = getCurrentPath();
  const isAuthPage = path === '/login' || path === '/register';

  if (!user && !isAuthPage) {
    path = '/login';
    window.history.replaceState({}, '', path);
  } else if (user && isAuthPage) {
    path = '/';
    window.history.replaceState({}, '', path);
  } else if (!routes.has(path)) {
    path = user ? '/' : '/login';
    window.history.replaceState({}, '', path);
  }

  const handler = routes.get(path);
  if (handler && currentRender) {
    currentRender(path, handler);
  }
}

export function startRouter() {
  if (initialized) return;
  initialized = true;
  window.addEventListener('popstate', () => {
    resolveRoute();
  });
  resolveRoute();
}
