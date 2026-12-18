import { api } from '../api.js';
import { openConfirmSheet } from '../components/confirmSheet.js';
import { clearNode, el, showToast } from '../dom.js';
import { CATEGORY_COLORS, CATEGORY_ICON_LIST, createIcon } from '../icons.js';
import { getState, setState, subscribe, triggerDataRefresh } from '../store.js';

export function renderCategoriesView(container) {
  let selectedType = 'expense';
  let selectedColor = '#0D9488';
  let selectedIcon = CATEGORY_ICON_LIST[0];
  let submitting = false;

  const bannerError = el('div', { className: 'form-banner-error', hidden: true });
  const nameInput = el('input', {
    id: 'cat-name',
    type: 'text',
    maxLength: '60',
    placeholder: 'e.g., Subscriptions, Bonus',
    className: 'input',
  });
  const nameErr = el('div', { className: 'field-error' });

  const expenseTab = el('button', {
    type: 'button',
    className: 'segmented-btn active expense',
    textContent: 'Expense',
  });
  const incomeTab = el('button', {
    type: 'button',
    className: 'segmented-btn',
    textContent: 'Income',
  });

  function setType(nextType) {
    selectedType = nextType;
    expenseTab.className = `segmented-btn ${selectedType === 'expense' ? 'active expense' : ''}`;
    incomeTab.className = `segmented-btn ${selectedType === 'income' ? 'active income' : ''}`;
  }
  expenseTab.addEventListener('click', () => setType('expense'));
  incomeTab.addEventListener('click', () => setType('income'));

  const palette = ['#0D9488', ...CATEGORY_COLORS.filter((c) => c !== '#0D9488')];
  const swatchButtons = [];
  const swatchGrid = el('div', { className: 'swatch-grid' });
  for (const hex of palette) {
    const btn = el('button', {
      type: 'button',
      className: `swatch-btn ${hex === selectedColor ? 'active' : ''}`,
      'aria-label': `Color ${hex}`,
      onClick: () => {
        selectedColor = hex;
        for (const b of swatchButtons) {
          b.btn.classList.toggle('active', b.hex === hex);
        }
      },
    });
    btn.style.backgroundColor = hex;
    swatchButtons.push({ btn, hex });
    swatchGrid.appendChild(btn);
  }

  const iconButtons = [];
  const iconGrid = el('div', { className: 'icon-picker-grid' });
  for (const iconName of CATEGORY_ICON_LIST) {
    const btn = el(
      'button',
      {
        type: 'button',
        className: `icon-pick-btn ${iconName === selectedIcon ? 'active' : ''}`,
        'aria-label': `Icon ${iconName}`,
        onClick: () => {
          selectedIcon = iconName;
          for (const item of iconButtons) {
            item.btn.classList.toggle('active', item.iconName === iconName);
          }
        },
      },
      [createIcon(iconName, 'icon icon-sm')]
    );
    iconButtons.push({ btn, iconName });
    iconGrid.appendChild(btn);
  }

  const submitBtn = el('button', {
    type: 'submit',
    className: 'btn btn-primary btn-block',
    textContent: 'Create Category',
  });

  const form = el('form', { className: 'form-stack', noValidate: true }, [
    bannerError,
    el('div', { className: 'field' }, [
      el('label', { for: 'cat-name', textContent: 'Category Name' }),
      nameInput,
      nameErr,
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'Type' }),
      el('div', { className: 'segmented' }, [expenseTab, incomeTab]),
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'Color' }),
      swatchGrid,
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'Icon' }),
      iconGrid,
    ]),
    submitBtn,
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    bannerError.hidden = true;
    nameErr.textContent = '';
    nameInput.classList.remove('invalid');

    const name = nameInput.value.trim();
    if (!name) {
      nameErr.textContent = 'Category name is required';
      nameInput.classList.add('invalid');
      return;
    }

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';

    try {
      await api.categories.create({
        name,
        type: selectedType,
        color: selectedColor,
        icon: selectedIcon,
      });
      const updated = await api.categories.list();
      setState({ categories: updated });
      nameInput.value = '';
      showToast(`Category "${name}" created`, 'success');
      triggerDataRefresh();
    } catch (err) {
      bannerError.textContent = err.message || 'Could not create category';
      bannerError.hidden = false;
    } finally {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Category';
    }
  });

  const createCard = el('section', { className: 'card' }, [
    el('div', { className: 'card-header' }, [
      el('div', {}, [
        el('h2', { className: 'card-title', textContent: 'New Custom Category' }),
        el('p', { className: 'card-subtitle', textContent: 'Organize transactions with custom labels.' }),
      ]),
    ]),
    form,
  ]);

  const listHost = el('div', { className: 'form-stack' });
  container.appendChild(el('div', { className: 'categories-split' }, [createCard, listHost]));

  function renderCategoryGroup(title, items) {
    const grid = el('div', { className: 'category-list' });
    for (const cat of items) {
      const badge = el('span', { className: 'cat-icon-badge' }, [
        createIcon(cat.icon, 'icon icon-sm'),
      ]);
      badge.style.color = cat.color;
      badge.style.backgroundColor = `${cat.color}1F`;

      const rightControl = cat.is_default
        ? el('span', { className: 'lock-pill', title: 'Global default category' }, [
            createIcon('lock', 'icon icon-sm'),
            el('span', { textContent: 'Default' }),
          ])
        : el(
            'button',
            {
              type: 'button',
              className: 'btn-icon danger',
              'aria-label': `Delete category ${cat.name}`,
              onClick: () =>
                openConfirmSheet({
                  title: 'Delete Category',
                  message: `Delete custom category "${cat.name}"?`,
                  onConfirm: async () => {
                    await api.categories.remove(cat.id);
                    const updated = await api.categories.list();
                    setState({ categories: updated });
                    showToast(`Deleted "${cat.name}"`, 'success');
                    triggerDataRefresh();
                  },
                }),
            },
            [createIcon('trash', 'icon icon-sm')]
          );

      grid.appendChild(
        el('div', { className: 'category-item' }, [
          el('div', { className: 'category-item-left' }, [
            badge,
            el('span', { className: 'category-item-name', textContent: cat.name }),
          ]),
          rightControl,
        ])
      );
    }

    return el('section', { className: 'card' }, [
      el('div', { className: 'card-header' }, [
        el('h2', { className: 'card-title', textContent: `${title} (${items.length})` }),
      ]),
      grid,
    ]);
  }

  function renderLists() {
    const { categories } = getState();
    clearNode(listHost);
    const expenses = categories.filter((c) => c.type === 'expense');
    const incomes = categories.filter((c) => c.type === 'income');
    listHost.append(
      renderCategoryGroup('Expense Categories', expenses),
      renderCategoryGroup('Income Categories', incomes)
    );
  }

  async function ensureCategories() {
    if (getState().categories.length === 0) {
      try {
        const categories = await api.categories.list();
        setState({ categories });
      } catch (err) {
        showToast(err.message || 'Could not load categories', 'error');
      }
    }
    renderLists();
  }

  const unsubscribe = subscribe(() => renderLists());
  ensureCategories();

  return () => unsubscribe();
}
