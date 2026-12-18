import { api, setUnauthorizedHandler } from './api.js';
import { renderAppShell } from './components/shell.js';
import { clearNode, closeSheet, el } from './dom.js';
import { navigate, registerRoute, setRouteRenderer, startRouter } from './router.js';
import { getState, setState, subscribe } from './store.js';
import { renderBudgetsView } from './views/budgets.js';
import { renderCategoriesView } from './views/categories.js';
import { renderDashboardView } from './views/dashboard.js';
import { renderLoginView } from './views/login.js';
import { renderMoreView } from './views/more.js';
import { renderRegisterView } from './views/register.js';
import { renderSettingsView } from './views/settings.js';
import { renderTransactionsView } from './views/transactions.js';

const appRoot = document.getElementById('app');

let activeViewCleanup = null;
let activeShellCleanup = null;

function unmountCurrentView() {
  closeSheet();
  if (activeViewCleanup) {
    activeViewCleanup();
    activeViewCleanup = null;
  }
  if (activeShellCleanup) {
    activeShellCleanup();
    activeShellCleanup = null;
  }
}

setUnauthorizedHandler(() => {
  navigate('/login', { replace: true });
});

registerRoute('/login', renderLoginView);
registerRoute('/register', renderRegisterView);
registerRoute('/', renderDashboardView);
registerRoute('/transactions', renderTransactionsView);
registerRoute('/budgets', renderBudgetsView);
registerRoute('/more', renderMoreView);
registerRoute('/categories', renderCategoriesView);
registerRoute('/settings', renderSettingsView);

setRouteRenderer((path, viewHandler) => {
  unmountCurrentView();
  clearNode(appRoot);

  const isAuthPage = path === '/login' || path === '/register';
  if (isAuthPage) {
    const cleanup = viewHandler(appRoot);
    activeViewCleanup = typeof cleanup === 'function' ? cleanup : null;
    return;
  }

  const shell = renderAppShell(path);
  appRoot.appendChild(shell.root);

  let lastMonth = getState().activeMonth;
  activeShellCleanup = subscribe((state) => {
    if (state.activeMonth !== lastMonth) {
      lastMonth = state.activeMonth;
      shell.updateMonthLabel(state.activeMonth);
    }
  });

  const cleanup = viewHandler(shell.contentEl);
  activeViewCleanup = typeof cleanup === 'function' ? cleanup : null;
});

async function bootstrap() {
  clearNode(appRoot);
  appRoot.appendChild(
    el('div', { className: 'auth-page' }, [
      el('div', { className: 'auth-card' }, [
        el('div', { className: 'skeleton skeleton-kpi' }),
      ]),
    ])
  );

  try {
    const user = await api.auth.me();
    const categories = await api.categories.list();
    setState({ user, categories, authChecked: true });
  } catch {
    setState({ user: null, categories: [], authChecked: true });
  }

  startRouter();
}

bootstrap();
