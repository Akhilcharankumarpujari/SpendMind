import { api } from '../api.js';
import { clearNode, closeSheet, el, openSheet, showToast } from '../dom.js';
import { getTodayDate } from '../format.js';
import { getState, setState, triggerDataRefresh } from '../store.js';

export async function openTransactionSheet(existingTx = null) {
  let { categories } = getState();
  if (!categories || categories.length === 0) {
    try {
      categories = await api.categories.list();
      setState({ categories });
    } catch (err) {
      showToast(err.message || 'Could not load categories', 'error');
      return;
    }
  }

  const isEdit = Boolean(existingTx);
  let activeType = existingTx?.type || 'expense';
  let submitting = false;

  const bannerError = el('div', { className: 'form-banner-error', hidden: true });
  const expenseTab = el('button', {
    type: 'button',
    className: `segmented-btn ${activeType === 'expense' ? 'active expense' : ''}`,
    textContent: 'Expense',
  });
  const incomeTab = el('button', {
    type: 'button',
    className: `segmented-btn ${activeType === 'income' ? 'active income' : ''}`,
    textContent: 'Income',
  });

  const amountInput = el('input', {
    id: 'tx-amount',
    type: 'number',
    inputMode: 'decimal',
    step: '0.01',
    min: '0.01',
    placeholder: '0.00',
    className: 'input num',
    value: existingTx ? String(existingTx.amount) : '',
  });
  const amountErr = el('div', { className: 'field-error' });

  const categorySelect = el('select', { id: 'tx-category', className: 'select' });
  const categoryErr = el('div', { className: 'field-error' });

  const dateInput = el('input', {
    id: 'tx-date',
    type: 'date',
    className: 'input',
    value: existingTx ? String(existingTx.transaction_date).slice(0, 10) : getTodayDate(),
  });
  const dateErr = el('div', { className: 'field-error' });

  const methodSelect = el('select', { id: 'tx-method', className: 'select' }, [
    el('option', { value: 'upi', textContent: 'UPI' }),
    el('option', { value: 'card', textContent: 'Card' }),
    el('option', { value: 'cash', textContent: 'Cash' }),
    el('option', { value: 'bank', textContent: 'Bank Transfer' }),
  ]);
  methodSelect.value = existingTx?.payment_method || 'upi';

  const descInput = el('input', {
    id: 'tx-desc',
    type: 'text',
    maxLength: '255',
    placeholder: 'e.g., Groceries or freelance payment',
    className: 'input',
    value: existingTx?.description || '',
  });

  const submitBtn = el('button', {
    type: 'submit',
    className: 'btn btn-primary',
    textContent: isEdit ? 'Save Changes' : 'Add Entry',
  });
  const cancelBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    textContent: 'Cancel',
    onClick: () => closeSheet(),
  });

  function populateCategories(preferredId = null) {
    clearNode(categorySelect);
    const matching = categories.filter((c) => c.type === activeType);
    if (matching.length === 0) {
      categorySelect.appendChild(
        el('option', { value: '', textContent: `No ${activeType} categories available` })
      );
      return;
    }
    for (const cat of matching) {
      categorySelect.appendChild(el('option', { value: String(cat.id), textContent: cat.name }));
    }
    if (preferredId && matching.some((c) => Number(c.id) === Number(preferredId))) {
      categorySelect.value = String(preferredId);
    }
  }

  function setType(nextType) {
    activeType = nextType;
    expenseTab.className = `segmented-btn ${activeType === 'expense' ? 'active expense' : ''}`;
    incomeTab.className = `segmented-btn ${activeType === 'income' ? 'active income' : ''}`;
    populateCategories(existingTx?.type === nextType ? existingTx.category_id : null);
  }

  expenseTab.addEventListener('click', () => setType('expense'));
  incomeTab.addEventListener('click', () => setType('income'));
  populateCategories(existingTx?.category_id);

  function clearErrors() {
    bannerError.hidden = true;
    amountErr.textContent = '';
    categoryErr.textContent = '';
    dateErr.textContent = '';
    amountInput.classList.remove('invalid');
    categorySelect.classList.remove('invalid');
    dateInput.classList.remove('invalid');
  }

  const form = el('form', { className: 'form-stack', noValidate: true }, [
    bannerError,
    el('div', { className: 'field' }, [
      el('label', { textContent: 'Type' }),
      el('div', { className: 'segmented' }, [expenseTab, incomeTab]),
    ]),
    el('div', { className: 'form-row-2' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'tx-amount', textContent: 'Amount' }),
        amountInput,
        amountErr,
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'tx-date', textContent: 'Date' }),
        dateInput,
        dateErr,
      ]),
    ]),
    el('div', { className: 'form-row-2' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'tx-category', textContent: 'Category' }),
        categorySelect,
        categoryErr,
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'tx-method', textContent: 'Payment Method' }),
        methodSelect,
      ]),
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'tx-desc', textContent: 'Note (optional)' }),
      descInput,
    ]),
    el('div', { className: 'sheet-actions' }, [cancelBtn, submitBtn]),
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    clearErrors();

    const amountVal = Number(amountInput.value);
    const categoryIdVal = Number(categorySelect.value);
    const dateVal = dateInput.value.trim();
    const descVal = descInput.value.trim();

    let hasError = false;
    if (!Number.isFinite(amountVal) || amountVal <= 0) {
      amountErr.textContent = 'Enter an amount > 0';
      amountInput.classList.add('invalid');
      hasError = true;
    }
    if (!Number.isInteger(categoryIdVal) || categoryIdVal <= 0) {
      categoryErr.textContent = 'Select a category';
      categorySelect.classList.add('invalid');
      hasError = true;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      dateErr.textContent = 'Select a valid date';
      dateInput.classList.add('invalid');
      hasError = true;
    }
    if (hasError) return;

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'Saving...' : 'Adding...';

    const payload = {
      type: activeType,
      amount: amountVal,
      category_id: categoryIdVal,
      transaction_date: dateVal,
      payment_method: methodSelect.value,
      description: descVal,
    };

    try {
      if (isEdit) {
        await api.transactions.update(existingTx.id, payload);
        showToast('Transaction updated', 'success');
      } else {
        await api.transactions.create(payload);
        showToast('Transaction added', 'success');
      }
      closeSheet();
      triggerDataRefresh();
    } catch (err) {
      bannerError.textContent = err.message || 'Could not save transaction';
      bannerError.hidden = false;
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? 'Save Changes' : 'Add Entry';
    }
  });

  openSheet({
    title: isEdit ? 'Edit Transaction' : 'New Transaction',
    contentEl: form,
  });
}
