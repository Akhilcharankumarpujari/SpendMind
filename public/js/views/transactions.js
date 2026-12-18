import { api } from '../api.js';
import { openConfirmSheet } from '../components/confirmSheet.js';
import { openTransactionSheet } from '../components/transactionSheet.js';
import { clearNode, debounce, el, showToast } from '../dom.js';
import {
  formatCurrency,
  formatPaymentMethod,
  groupTransactionsByDate,
} from '../format.js';
import { createIcon } from '../icons.js';
import { getState, setTxFilters, subscribe, triggerDataRefresh } from '../store.js';

export function renderTransactionsView(container) {
  let activeFetchId = 0;
  let lastKey = '';

  const { txFilters, categories } = getState();

  const searchInput = el('input', {
    type: 'search',
    className: 'input',
    placeholder: 'Search notes or category...',
    value: txFilters.search,
    'aria-label': 'Search transactions',
  });

  const typeSelect = el('select', { className: 'select', 'aria-label': 'Filter by type' }, [
    el('option', { value: '', textContent: 'All Types' }),
    el('option', { value: 'expense', textContent: 'Expense' }),
    el('option', { value: 'income', textContent: 'Income' }),
  ]);
  typeSelect.value = txFilters.type;

  const categorySelect = el('select', { className: 'select', 'aria-label': 'Filter by category' });
  function syncCategoryOptions() {
    const currentVal = getState().txFilters.categoryId;
    clearNode(categorySelect);
    categorySelect.appendChild(el('option', { value: '', textContent: 'All Categories' }));
    for (const cat of getState().categories) {
      categorySelect.appendChild(
        el('option', { value: String(cat.id), textContent: `${cat.name} (${cat.type})` })
      );
    }
    categorySelect.value = currentVal;
  }
  syncCategoryOptions();

  const methodSelect = el('select', { className: 'select', 'aria-label': 'Filter by payment method' }, [
    el('option', { value: '', textContent: 'All Methods' }),
    el('option', { value: 'upi', textContent: 'UPI' }),
    el('option', { value: 'card', textContent: 'Card' }),
    el('option', { value: 'cash', textContent: 'Cash' }),
    el('option', { value: 'bank', textContent: 'Bank Transfer' }),
  ]);
  methodSelect.value = txFilters.paymentMethod;

  const sortSelect = el('select', { className: 'select', 'aria-label': 'Sort transactions' }, [
    el('option', { value: 'date_desc', textContent: 'Newest First' }),
    el('option', { value: 'date_asc', textContent: 'Oldest First' }),
    el('option', { value: 'amount_desc', textContent: 'Highest Amount' }),
    el('option', { value: 'amount_asc', textContent: 'Lowest Amount' }),
  ]);
  sortSelect.value = txFilters.sort;

  const exportBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-secondary btn-block',
      onClick: () => {
        const { activeMonth, txFilters: f } = getState();
        const url = api.transactions.exportUrl({
          format: 'xlsx',
          month: activeMonth,
          type: f.type,
          categoryId: f.categoryId,
          paymentMethod: f.paymentMethod,
          search: f.search,
          sort: f.sort,
        });
        window.location.assign(url);
      },
    },
    [createIcon('download', 'icon icon-sm'), el('span', { textContent: 'Export Excel' })]
  );

  const debouncedSearch = debounce((value) => {
    setTxFilters({ search: value.trim(), page: 1 });
  }, 300);

  searchInput.addEventListener('input', (e) => debouncedSearch(e.target.value));
  typeSelect.addEventListener('change', (e) => setTxFilters({ type: e.target.value, page: 1 }));
  categorySelect.addEventListener('change', (e) =>
    setTxFilters({ categoryId: e.target.value, page: 1 })
  );
  methodSelect.addEventListener('change', (e) =>
    setTxFilters({ paymentMethod: e.target.value, page: 1 })
  );
  sortSelect.addEventListener('change', (e) => setTxFilters({ sort: e.target.value, page: 1 }));

  const toolbarCard = el('section', { className: 'card' }, [
    el('div', { className: 'toolbar' }, [
      el('div', { className: 'search-box' }, [
        el('span', { className: 'search-icon' }, [createIcon('search', 'icon icon-sm')]),
        searchInput,
      ]),
      el('div', { className: 'filter-grid' }, [
        typeSelect,
        categorySelect,
        methodSelect,
        sortSelect,
      ]),
      exportBtn,
    ]),
  ]);

  const listHost = el('div', { className: 'form-stack' });
  container.append(toolbarCard, listHost);

  function renderListSkeleton() {
    clearNode(listHost);
    const stack = el('div', { className: 'card form-stack' });
    for (let i = 0; i < 5; i++) {
      stack.appendChild(el('div', { className: 'skeleton skeleton-line' }));
    }
    listHost.appendChild(stack);
  }

  async function loadTransactions() {
    const { activeMonth, txFilters: f, refreshVersion, user, categories: latestCats } = getState();
    if (!user) return;
    if (latestCats.length !== categories.length) {
      syncCategoryOptions();
    }

    const currencyCode = user.currency_code || 'INR';
    const key = JSON.stringify({ activeMonth, f, refreshVersion, currencyCode });
    if (key === lastKey) return;
    lastKey = key;

    const fetchId = ++activeFetchId;
    renderListSkeleton();

    try {
      const result = await api.transactions.list({
        month: activeMonth,
        type: f.type,
        categoryId: f.categoryId,
        paymentMethod: f.paymentMethod,
        search: f.search,
        sort: f.sort,
        page: f.page,
        limit: f.limit,
      });

      if (fetchId !== activeFetchId) return;
      clearNode(listHost);

      const { data, pagination } = result;
      if (data.length === 0) {
        const hasFilters = Boolean(f.type || f.categoryId || f.paymentMethod || f.search);
        listHost.appendChild(
          el('div', { className: 'card empty-state' }, [
            el('div', {
              className: 'empty-state-title',
              textContent: hasFilters
                ? 'No matching transactions'
                : 'No transactions this month',
            }),
            el('p', {
              textContent: hasFilters
                ? 'Try clearing your search or filter criteria.'
                : 'Tap the + button below to record an entry.',
            }),
            hasFilters
              ? el('button', {
                  type: 'button',
                  className: 'btn btn-secondary',
                  textContent: 'Clear Filters',
                  onClick: () => {
                    searchInput.value = '';
                    typeSelect.value = '';
                    categorySelect.value = '';
                    methodSelect.value = '';
                    setTxFilters({
                      type: '',
                      categoryId: '',
                      paymentMethod: '',
                      search: '',
                      page: 1,
                    });
                  },
                })
              : el('button', {
                  type: 'button',
                  className: 'btn btn-primary',
                  textContent: '+ Add Transaction',
                  onClick: () => openTransactionSheet(),
                }),
          ])
        );
        return;
      }

      const grouped = groupTransactionsByDate(data);
      const groupsWrap = el('div', { className: 'date-groups' });

      for (const group of grouped) {
        const list = el('div', { className: 'tx-list' });
        for (const tx of group.items) {
          const badge = el('span', { className: 'cat-icon-badge' }, [
            createIcon(tx.category_icon, 'icon icon-sm'),
          ]);
          badge.style.color = tx.category_color;
          badge.style.backgroundColor = `${tx.category_color}1F`;

          const prefix = tx.type === 'income' ? '+' : '-';

          list.appendChild(
            el('div', { className: 'tx-row' }, [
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
                  textContent: `${prefix}${formatCurrency(tx.amount, currencyCode)}`,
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
            ])
          );
        }

        groupsWrap.appendChild(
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

      const startItem = (pagination.page - 1) * pagination.limit + 1;
      const endItem = Math.min(pagination.page * pagination.limit, pagination.total);

      const prevBtn = el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        textContent: 'Prev',
        disabled: pagination.page <= 1,
        onClick: () => setTxFilters({ page: pagination.page - 1 }),
      });
      const nextBtn = el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        textContent: 'Next',
        disabled: pagination.page >= pagination.totalPages,
        onClick: () => setTxFilters({ page: pagination.page + 1 }),
      });

      listHost.append(
        groupsWrap,
        el('div', { className: 'card pagination' }, [
          el('span', {
            className: 'num',
            textContent: `Showing ${startItem}–${endItem} of ${pagination.total}`,
          }),
          el('div', { className: 'pagination-controls' }, [
            prevBtn,
            el('span', {
              className: 'num',
              textContent: `Page ${pagination.page} / ${pagination.totalPages}`,
            }),
            nextBtn,
          ]),
        ])
      );
    } catch (err) {
      if (fetchId !== activeFetchId) return;
      clearNode(listHost);
      listHost.appendChild(
        el('div', { className: 'card empty-state' }, [
          el('div', { className: 'empty-state-title', textContent: 'Could not load transactions' }),
          el('p', { textContent: err.message || 'Please try again.' }),
        ])
      );
    }
  }

  const unsubscribe = subscribe(() => loadTransactions());
  loadTransactions();

  return () => {
    debouncedSearch.cancel();
    unsubscribe();
  };
}
