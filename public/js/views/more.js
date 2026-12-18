import { api } from '../api.js';
import { el, showToast } from '../dom.js';
import { formatMonthLabel } from '../format.js';
import { createIcon } from '../icons.js';
import { navigate } from '../router.js';
import { getState, setState } from '../store.js';

function getInitials(name = 'U') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return String(name).slice(0, 2).toUpperCase() || 'U';
}

function createMenuRow({ icon, title, subtitle, danger = false, onClick }) {
  return el(
    'button',
    {
      type: 'button',
      className: 'menu-row',
      onClick,
    },
    [
      el('div', { className: 'menu-row-left' }, [
        el('span', { className: `menu-icon ${danger ? 'danger' : ''}` }, [
          createIcon(icon, 'icon icon-sm'),
        ]),
        el('div', {}, [
          el('div', { className: `menu-title ${danger ? 'danger' : ''}`, textContent: title }),
          el('div', { className: 'menu-sub', textContent: subtitle }),
        ]),
      ]),
      createIcon('chevron-right', 'icon icon-sm'),
    ]
  );
}

export function renderMoreView(container) {
  const { user, activeMonth } = getState();

  const profileCard = el('section', { className: 'profile-card' }, [
    el('div', { className: 'user-avatar', textContent: getInitials(user?.name) }),
    el('div', { className: 'user-meta' }, [
      el('div', { className: 'user-name', textContent: user?.name || 'User' }),
      el('div', { className: 'user-email', textContent: user?.email || '' }),
    ]),
    el('span', { className: 'badge', textContent: user?.currency_code || 'INR' }),
  ]);

  const menuCard = el('nav', { className: 'menu-list', 'aria-label': 'More options' }, [
    createMenuRow({
      icon: 'categories',
      title: 'Categories',
      subtitle: 'Create & manage custom income/expense labels',
      onClick: () => navigate('/categories'),
    }),
    createMenuRow({
      icon: 'settings',
      title: 'Account Settings',
      subtitle: 'Display name & preferred currency',
      onClick: () => navigate('/settings'),
    }),
    createMenuRow({
      icon: 'download',
      title: 'Export Excel',
      subtitle: `Download ${formatMonthLabel(activeMonth, 'long')} (.xlsx)`,
      onClick: () => {
        const url = api.transactions.exportUrl({
          format: 'xlsx',
          month: getState().activeMonth,
        });
        window.location.assign(url);
        showToast('Downloading Excel export...', 'info');
      },
    }),
    createMenuRow({
      icon: 'logout',
      title: 'Sign Out',
      subtitle: 'Log out of your current session',
      danger: true,
      onClick: async () => {
        try {
          await api.auth.logout();
        } catch {
          // Proceed locally if session already expired
        }
        setState({ user: null, categories: [] });
        window.location.href = '/';
      },
    }),
  ]);

  const versionFooter = el('div', {
    className: 'app-version-footer',
    textContent: 'SpendMind v1.0',
  });

  container.append(profileCard, menuCard, versionFooter);
  return () => {};
}
