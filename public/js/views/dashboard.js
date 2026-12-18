import { api } from '../api.js';
import {
  destroyDashboardCharts,
  renderCashflowChart,
  renderCategoryDonut,
} from '../components/charts.js';
import { openConfirmSheet } from '../components/confirmSheet.js';
import { openTransactionSheet } from '../components/transactionSheet.js';
import { clearNode, el, showToast } from '../dom.js';
import {
  formatCurrency,
  formatMonthLabel,
  formatPaymentMethod,
  groupTransactionsByDate,
} from '../format.js';
import { createIcon } from '../icons.js';
import { navigate } from '../router.js';
import { getState, subscribe, triggerDataRefresh } from '../store.js';

function createDeltaPill(deltaPct, { invertGood = false } = {}) {
  if (deltaPct === null || deltaPct === undefined) {
    return el('span', { className: 'delta-pill neutral', textContent: 'New vs last mo' });
  }
  if (deltaPct === 0) {
    return el('span', { className: 'delta-pill neutral', textContent: '0% vs last mo' });
  }

  const isUp = deltaPct > 0;
  const isGood = invertGood ? !isUp : isUp;
  const sign = isUp ? '+' : '';
  return el('span', {
    className: `delta-pill ${isGood ? 'up-good' : 'down-bad'}`,
    textContent: `${sign}${deltaPct}% vs last mo`,
  });
}

function renderSkeleton(container) {
  clearNode(container);
  container.append(
    el('div', { className: 'skeleton skeleton-kpi' }),
    el('div', { className: 'kpi-grid' }, [
      el('div', { className: 'skeleton skeleton-kpi' }),
      el('div', { className: 'skeleton skeleton-kpi' }),
    ]),
    el('div', { className: 'skeleton skeleton-chart' })
  );
}

function buildTransactionRow(tx, currencyCode) {
  const badge = el('span', { className: 'cat-icon-badge' }, [
    createIcon(tx.category_icon, 'icon icon-sm'),
  ]);
  badge.style.color = tx.category_color;
  badge.style.backgroundColor = `${tx.category_color}1F`;

  const amountPrefix = tx.type === 'income' ? '+' : '-';

  return el('div', { className: 'tx-row' }, [
    el('div', { className: 'tx-row-left' }, [
      badge,
      el('div', { className: 'tx-info' }, [
        el('div', {
          className: 'tx-title',
          textContent: tx.description || tx.category_name,
        }),
        el('div', { className: 'tx-sub' }, [
          el('span', { textContent: tx.category_name }),
          el('span', { textContent: '•' }),
          el('span', { textContent: formatPaymentMethod(tx.payment_method) }),
        ]),
      ]),
    ]),
    el('div', { className: 'tx-row-right' }, [
      el('div', {
        className: `amount-cell ${tx.type}`,
        textContent: `${amountPrefix}${formatCurrency(tx.amount, currencyCode)}`,
      }),
      el('div', { className: 'row-actions' }, [
        el(
          'button',
          {
            type: 'button',
            className: 'btn-icon',
            'aria-label': 'Edit transaction',
            onClick: () => openTransactionSheet(tx),
          },
          [createIcon('edit', 'icon icon-sm')]
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-icon danger',
            'aria-label': 'Delete transaction',
            onClick: () =>
              openConfirmSheet({
                title: 'Delete Transaction',
                message: `Delete "${tx.description || tx.category_name}" (${formatCurrency(tx.amount, currencyCode)})?`,
                onConfirm: async () => {
                  await api.transactions.remove(tx.id);
                  showToast('Transaction deleted', 'success');
                  triggerDataRefresh();
                },
              }),
          },
          [createIcon('trash', 'icon icon-sm')]
        ),
      ]),
    ]),
  ]);
}

export function renderDashboardView(container) {
  let activeFetchId = 0;
  let lastKey = '';

  async function loadDashboard() {
    const { activeMonth, refreshVersion, user } = getState();
    if (!user) return;

    const currencyCode = user.currency_code || 'INR';
    const currentKey = `${activeMonth}:${refreshVersion}:${currencyCode}`;
    if (currentKey === lastKey) return;
    lastKey = currentKey;

    const fetchId = ++activeFetchId;
    renderSkeleton(container);

    try {
      const [summary, budgets] = await Promise.all([
        api.summary.get(activeMonth),
        api.budgets.list(activeMonth),
      ]);

      if (fetchId !== activeFetchId) return;
      destroyDashboardCharts();
      clearNode(container);

      // 1. Clean Teal Hero Balance Card
      const heroCard = el('section', { className: 'hero-balance' }, [
        el('div', { className: 'hero-top' }, [
          el('span', { textContent: `Net Balance • ${formatMonthLabel(activeMonth)}` }),
          el('span', { className: 'num', textContent: `${summary.transactionCount} txns` }),
        ]),
        el('div', {
          className: 'hero-amount',
          textContent: formatCurrency(summary.netBalance, currencyCode),
        }),
        el('div', { className: 'hero-sub-grid' }, [
          el('div', {}, [
            el('div', { className: 'hero-stat-label', textContent: 'Monthly Income' }),
            el('div', {
              className: 'hero-stat-val',
              textContent: formatCurrency(summary.totalIncome, currencyCode),
            }),
          ]),
          el('div', {}, [
            el('div', { className: 'hero-stat-label', textContent: 'Monthly Expenses' }),
            el('div', {
              className: 'hero-stat-val',
              textContent: formatCurrency(summary.totalExpense, currencyCode),
            }),
          ]),
        ]),
      ]);

      // 2. MoM Delta + Savings Rate KPIs
      const kpiGrid = el('div', { className: 'kpi-grid' }, [
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-top' }, [
            el('span', { className: 'kpi-label', textContent: 'Income MoM' }),
            el('span', { className: 'kpi-icon income' }, [createIcon('trending-up', 'icon icon-sm')]),
          ]),
          el('div', {
            className: 'kpi-value',
            textContent: formatCurrency(summary.totalIncome, currencyCode),
          }),
          createDeltaPill(summary.incomeDeltaPct),
        ]),
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-top' }, [
            el('span', { className: 'kpi-label', textContent: 'Expenses MoM' }),
            el('span', { className: 'kpi-icon expense' }, [createIcon('trending-down', 'icon icon-sm')]),
          ]),
          el('div', {
            className: 'kpi-value',
            textContent: formatCurrency(summary.totalExpense, currencyCode),
          }),
          createDeltaPill(summary.expenseDeltaPct, { invertGood: true }),
        ]),
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-top' }, [
            el('span', { className: 'kpi-label', textContent: 'Savings Rate' }),
            el('span', { className: 'kpi-icon accent' }, [createIcon('percent', 'icon icon-sm')]),
          ]),
          el('div', {
            className: `kpi-value ${summary.savingsRate >= 0 ? 'positive' : 'negative'}`,
            textContent: `${summary.savingsRate}%`,
          }),
          el('span', {
            className: 'delta-pill neutral',
            textContent: summary.totalIncome > 0 ? 'Income retained' : 'No income yet',
          }),
        ]),
        el('div', { className: 'kpi-card' }, [
          el('div', { className: 'kpi-top' }, [
            el('span', { className: 'kpi-label', textContent: 'Active Budgets' }),
            el('span', { className: 'kpi-icon accent' }, [createIcon('budgets', 'icon icon-sm')]),
          ]),
          el('div', { className: 'kpi-value', textContent: String(budgets.length) }),
          el('span', {
            className: 'delta-pill neutral',
            textContent: `${budgets.filter((b) => b.percentUsed >= 80).length} alert(s)`,
          }),
        ]),
      ]);

      container.append(heroCard, kpiGrid);

      // 3. Budget Alert Strip (>= 80% used)
      const alerts = budgets.filter((b) => b.percentUsed >= 80);
      if (alerts.length > 0) {
        const hasExceeded = alerts.some((b) => b.status === 'exceeded');
        const chips = alerts.map((b) =>
          el('span', { className: 'alert-chip' }, [
            el('strong', { textContent: b.category_name }),
            el('span', { textContent: `${b.percentUsed}%` }),
          ])
        );

        container.appendChild(
          el('section', { className: `alert-strip ${hasExceeded ? 'has-exceeded' : ''}` }, [
            el('div', { className: 'alert-strip-head' }, [
              el('div', { className: 'alert-strip-title' }, [
                createIcon('alert', 'icon icon-sm'),
                el('span', {
                  textContent: hasExceeded ? 'Budget limit exceeded' : 'Approaching budget limit',
                }),
              ]),
              el('button', {
                type: 'button',
                className: 'btn btn-ghost',
                textContent: 'Budgets',
                onClick: () => navigate('/budgets'),
              }),
            ]),
            el('div', { className: 'alert-chips' }, chips),
          ])
        );
      }

      // 4. Charts (Light Mode Clean Teal)
      const cashflowCanvas = el('canvas', { 'aria-label': 'Daily cashflow chart' });
      const cashflowCard = el('section', { className: 'card' }, [
        el('div', { className: 'card-header' }, [
          el('div', {}, [
            el('h2', { className: 'card-title', textContent: 'Daily Cashflow' }),
            el('p', {
              className: 'card-subtitle',
              textContent: formatMonthLabel(activeMonth, 'long'),
            }),
          ]),
        ]),
        el('div', { className: 'chart-box' }, [cashflowCanvas]),
      ]);

      let donutBody;
      let donutCanvas = null;
      if (summary.categoryBreakdown.length === 0) {
        donutBody = el('div', { className: 'empty-state' }, [
          el('div', { className: 'empty-state-title', textContent: 'No expenses recorded' }),
          el('p', { textContent: 'Tap + below to add an expense.' }),
        ]);
      } else {
        donutCanvas = el('canvas', { 'aria-label': 'Spending by category chart' });
        const legend = el(
          'div',
          { className: 'donut-legend' },
          summary.categoryBreakdown.map((item) => {
            const dot = el('span', { className: 'legend-dot' });
            dot.style.backgroundColor = item.color;
            return el('div', { className: 'legend-item' }, [
              el('div', { className: 'legend-left' }, [
                dot,
                el('span', { className: 'legend-name', textContent: item.name }),
              ]),
              el('div', { className: 'legend-right' }, [
                el('span', { textContent: formatCurrency(item.total, currencyCode) }),
                el('span', { className: 'legend-pct', textContent: `${item.percent}%` }),
              ]),
            ]);
          })
        );
        donutBody = el('div', { className: 'donut-wrap' }, [
          el('div', { className: 'donut-canvas-box' }, [donutCanvas]),
          legend,
        ]);
      }

      const donutCard = el('section', { className: 'card' }, [
        el('div', { className: 'card-header' }, [
          el('div', {}, [
            el('h2', { className: 'card-title', textContent: 'Spending by Category' }),
            el('p', { className: 'card-subtitle', textContent: 'Share of monthly expenses' }),
          ]),
        ]),
        donutBody,
      ]);

      container.appendChild(el('div', { className: 'charts-grid' }, [cashflowCard, donutCard]));

      renderCashflowChart(cashflowCanvas, summary.dailyCashflow, currencyCode);
      if (donutCanvas) {
        renderCategoryDonut(donutCanvas, summary.categoryBreakdown, currencyCode);
      }

      // 5. Recent Transactions (Date-Grouped Cards)
      const recentSectionHeader = el('div', { className: 'card-header' }, [
        el('div', {}, [
          el('h2', { className: 'card-title', textContent: 'Recent Activity' }),
          el('p', { className: 'card-subtitle', textContent: 'Latest 5 entries' }),
        ]),
        el('button', {
          type: 'button',
          className: 'btn btn-ghost',
          textContent: 'See All',
          onClick: () => navigate('/transactions'),
        }),
      ]);

      if (summary.recentTransactions.length === 0) {
        container.appendChild(
          el('section', { className: 'card' }, [
            recentSectionHeader,
            el('div', { className: 'empty-state' }, [
              el('div', { className: 'empty-state-title', textContent: 'No transactions this month' }),
              el('p', { textContent: 'Tap the + button below to record your first entry.' }),
              el('button', {
                type: 'button',
                className: 'btn btn-primary',
                textContent: '+ Add Transaction',
                onClick: () => openTransactionSheet(),
              }),
            ]),
          ])
        );
      } else {
        const grouped = groupTransactionsByDate(summary.recentTransactions);
        const groupsEl = el('div', { className: 'date-groups' });

        for (const group of grouped) {
          const list = el(
            'div',
            { className: 'tx-list' },
            group.items.map((tx) => buildTransactionRow(tx, currencyCode))
          );

          groupsEl.appendChild(
            el('div', { className: 'date-group' }, [
              el('div', { className: 'date-group-header' }, [
                el('span', { textContent: group.label }),
                el('span', {
                  className: 'num',
                  textContent: `${group.netTotal >= 0 ? '+' : '-'}${formatCurrency(Math.abs(group.netTotal), currencyCode)}`,
                }),
              ]),
              el('div', { className: 'date-group-card' }, [list]),
            ])
          );
        }

        container.appendChild(
          el('section', {}, [recentSectionHeader, groupsEl])
        );
      }
    } catch (err) {
      if (fetchId !== activeFetchId) return;
      clearNode(container);
      container.appendChild(
        el('div', { className: 'card empty-state' }, [
          el('div', { className: 'empty-state-title', textContent: 'Failed to load dashboard' }),
          el('p', { textContent: err.message || 'Please check your connection and try again.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary',
            textContent: 'Retry',
            onClick: () => {
              lastKey = '';
              loadDashboard();
            },
          }),
        ])
      );
    }
  }

  const unsubscribe = subscribe(() => loadDashboard());
  loadDashboard();

  return () => {
    unsubscribe();
    destroyDashboardCharts();
  };
}
