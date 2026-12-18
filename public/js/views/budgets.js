import { api } from '../api.js';
import { openBudgetSheet } from '../components/budgetSheet.js';
import { openConfirmSheet } from '../components/confirmSheet.js';
import { clearNode, el, showToast } from '../dom.js';
import { formatCurrency, formatMonthLabel } from '../format.js';
import { createIcon } from '../icons.js';
import { getState, subscribe, triggerDataRefresh } from '../store.js';

const STATUS_LABEL = {
  ok: 'On Track',
  warning: 'Near Limit',
  exceeded: 'Exceeded',
};

const STATUS_BADGE_CLASS = {
  ok: 'ok',
  warning: 'warning',
  exceeded: 'expense',
};

export function renderBudgetsView(container) {
  let activeFetchId = 0;
  let lastKey = '';

  const monthSubtitle = el('p', { className: 'card-subtitle' });
  const headerBar = el('section', { className: 'card' }, [
    el('div', { className: 'form-stack' }, [
      el('div', {}, [
        el('h2', { className: 'card-title', textContent: 'Category Spending Limits' }),
        monthSubtitle,
      ]),
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-primary btn-block',
          onClick: () => openBudgetSheet(),
        },
        [createIcon('plus', 'icon icon-sm'), el('span', { textContent: 'Set Monthly Budget' })]
      ),
    ]),
  ]);

  const bodyHost = el('div');
  container.append(headerBar, bodyHost);

  function renderSkeleton() {
    clearNode(bodyHost);
    bodyHost.appendChild(
      el('div', { className: 'budgets-grid' }, [
        el('div', { className: 'skeleton skeleton-kpi' }),
        el('div', { className: 'skeleton skeleton-kpi' }),
      ])
    );
  }

  async function loadBudgets() {
    const { activeMonth, refreshVersion, user } = getState();
    if (!user) return;

    const currencyCode = user.currency_code || 'INR';
    monthSubtitle.textContent = `Budgets for ${formatMonthLabel(activeMonth, 'long')}`;

    const key = `${activeMonth}:${refreshVersion}:${currencyCode}`;
    if (key === lastKey) return;
    lastKey = key;

    const fetchId = ++activeFetchId;
    renderSkeleton();

    try {
      const budgets = await api.budgets.list(activeMonth);
      if (fetchId !== activeFetchId) return;
      clearNode(bodyHost);

      if (budgets.length === 0) {
        bodyHost.appendChild(
          el('div', { className: 'card empty-state' }, [
            el('div', {
              className: 'empty-state-title',
              textContent: `No budgets set for ${formatMonthLabel(activeMonth)}`,
            }),
            el('p', {
              textContent: 'Set monthly category spending limits to monitor your progress and get 80%/100% alerts.',
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-primary',
              textContent: '+ Set Budget',
              onClick: () => openBudgetSheet(),
            }),
          ])
        );
        return;
      }

      const grid = el('div', { className: 'budgets-grid' });
      const fillsToAnimate = [];

      for (const b of budgets) {
        const iconBadge = el('span', { className: 'cat-icon-badge' }, [
          createIcon(b.category_icon, 'icon icon-sm'),
        ]);
        iconBadge.style.color = b.category_color;
        iconBadge.style.backgroundColor = `${b.category_color}1F`;

        const progressFill = el('div', {
          className: `progress-fill ${b.status === 'ok' ? '' : b.status}`,
        });
        fillsToAnimate.push({
          node: progressFill,
          targetPct: Math.min(Math.max(b.percentUsed, 0), 100),
        });

        const remainingText =
          b.remaining >= 0
            ? `${formatCurrency(b.remaining, currencyCode)} left`
            : `Over by ${formatCurrency(Math.abs(b.remaining), currencyCode)}`;

        const card = el('article', { className: 'budget-card' }, [
          el('div', { className: 'budget-head' }, [
            el('div', { className: 'cat-cell' }, [
              iconBadge,
              el('strong', { textContent: b.category_name }),
            ]),
            el('div', { className: 'row-actions' }, [
              el('span', {
                className: `badge ${STATUS_BADGE_CLASS[b.status] || 'ok'}`,
                textContent: STATUS_LABEL[b.status] || 'On Track',
              }),
              el(
                'button',
                {
                  type: 'button',
                  className: 'btn-icon',
                  'aria-label': `Edit ${b.category_name} budget`,
                  onClick: () => openBudgetSheet(b),
                },
                [createIcon('edit', 'icon icon-sm')]
              ),
              el(
                'button',
                {
                  type: 'button',
                  className: 'btn-icon danger',
                  'aria-label': `Delete ${b.category_name} budget`,
                  onClick: () =>
                    openConfirmSheet({
                      title: 'Delete Budget',
                      message: `Remove the ${formatMonthLabel(b.month_year)} budget for "${b.category_name}"?`,
                      onConfirm: async () => {
                        await api.budgets.remove(b.id);
                        showToast('Budget removed', 'success');
                        triggerDataRefresh();
                      },
                    }),
                },
                [createIcon('trash', 'icon icon-sm')]
              ),
            ]),
          ]),
          el('div', { className: 'budget-amounts' }, [
            el('span', {
              className: 'budget-spent',
              textContent: formatCurrency(b.spent, currencyCode),
            }),
            el('span', {
              className: 'budget-limit',
              textContent: `of ${formatCurrency(b.limit_amount, currencyCode)}`,
            }),
          ]),
          el('div', { className: 'progress-track' }, [progressFill]),
          el('div', { className: 'budget-foot' }, [
            el('span', { textContent: remainingText }),
            el('span', { textContent: `${b.percentUsed}% used` }),
          ]),
        ]);

        grid.appendChild(card);
      }

      bodyHost.appendChild(grid);

      requestAnimationFrame(() => {
        for (const item of fillsToAnimate) {
          item.node.style.width = `${item.targetPct}%`;
        }
      });
    } catch (err) {
      if (fetchId !== activeFetchId) return;
      clearNode(bodyHost);
      bodyHost.appendChild(
        el('div', { className: 'card empty-state' }, [
          el('div', { className: 'empty-state-title', textContent: 'Failed to load budgets' }),
          el('p', { textContent: err.message || 'Please try again.' }),
        ])
      );
    }
  }

  const unsubscribe = subscribe(() => loadBudgets());
  loadBudgets();

  return () => unsubscribe();
}
