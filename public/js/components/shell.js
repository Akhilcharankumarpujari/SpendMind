import { el } from '../dom.js';
import { formatMonthLabel, shiftMonth } from '../format.js';
import { brandLogo, createIcon } from '../icons.js';
import { navigate } from '../router.js';
import { getState, setState, setTxFilters } from '../store.js';
import { openTransactionSheet } from './transactionSheet.js';

const BOTTOM_TABS = [
  { path: '/', label: 'Home', icon: 'dashboard' },
  { path: '/transactions', label: 'History', icon: 'transactions' },
  { type: 'fab' },
  { path: '/budgets', label: 'Budgets', icon: 'budgets' },
  { path: '/more', label: 'More', icon: 'more', matchPaths: ['/more', '/categories', '/settings'] },
];

const ROUTE_TITLES = {
  '/': 'SpendMind',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/more': 'More',
  '/categories': 'Categories',
  '/settings': 'Settings',
};

export function renderAppShell(currentPath) {
  const { activeMonth } = getState();
  const isMoreSubpage = currentPath === '/categories' || currentPath === '/settings';

  const leftSlot = isMoreSubpage
    ? el(
        'button',
        {
          type: 'button',
          className: 'back-btn',
          'aria-label': 'Back to More',
          onClick: () => navigate('/more'),
        },
        [createIcon('chevron-left', 'icon icon-sm')]
      )
    : brandLogo('brand-logo');

  const monthLabelEl = el('span', {
    className: 'month-label num',
    textContent: formatMonthLabel(activeMonth, 'short'),
  });

  function changeMonth(delta) {
    const nextMonth = shiftMonth(getState().activeMonth, delta);
    setTxFilters({ page: 1 });
    setState({ activeMonth: nextMonth });
  }

  const monthSwitcher = el(
    'div',
    { className: 'month-switcher', role: 'group', 'aria-label': 'Active month' },
    [
      el(
        'button',
        {
          type: 'button',
          className: 'month-nav-btn',
          'aria-label': 'Previous month',
          onClick: () => changeMonth(-1),
        },
        [createIcon('chevron-left', 'icon icon-sm')]
      ),
      monthLabelEl,
      el(
        'button',
        {
          type: 'button',
          className: 'month-nav-btn',
          'aria-label': 'Next month',
          onClick: () => changeMonth(1),
        },
        [createIcon('chevron-right', 'icon icon-sm')]
      ),
    ]
  );

  const topbar = el('header', { className: 'topbar' }, [
    el('div', { className: 'topbar-left' }, [
      leftSlot,
      el('h1', { className: 'page-title', textContent: ROUTE_TITLES[currentPath] || 'SpendMind' }),
    ]),
    monthSwitcher,
  ]);

  const contentEl = el('main', { className: 'page-content', id: 'page-content' });

  const bottomNav = el('nav', { className: 'bottom-nav', 'aria-label': 'Primary navigation' });
  for (const tab of BOTTOM_TABS) {
    if (tab.type === 'fab') {
      bottomNav.appendChild(
        el('div', { className: 'fab-slot' }, [
          el(
            'button',
            {
              type: 'button',
              className: 'fab-add',
              'aria-label': 'Add transaction',
              title: 'Add transaction',
              onClick: () => openTransactionSheet(),
            },
            [createIcon('plus', 'icon icon-lg')]
          ),
        ])
      );
      continue;
    }

    const isActive = tab.matchPaths
      ? tab.matchPaths.includes(currentPath)
      : currentPath === tab.path;

    bottomNav.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: `bottom-nav-btn ${isActive ? 'active' : ''}`,
          onClick: () => navigate(tab.path),
        },
        [createIcon(tab.icon, 'icon icon-sm'), el('span', { textContent: tab.label })]
      )
    );
  }

  const root = el('div', { className: 'app-shell' }, [topbar, contentEl, bottomNav]);

  return {
    root,
    contentEl,
    updateMonthLabel: (m) => {
      monthLabelEl.textContent = formatMonthLabel(m, 'short');
    },
  };
}
