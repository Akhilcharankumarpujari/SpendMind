import { api } from '../api.js';
import { closeSheet, el, openSheet, showToast } from '../dom.js';
import { getState, setState, triggerDataRefresh } from '../store.js';

export async function openBudgetSheet(existingBudget = null) {
  let { categories, activeMonth } = getState();
  if (!categories || categories.length === 0) {
    try {
      categories = await api.categories.list();
      setState({ categories });
    } catch (err) {
      showToast(err.message || 'Could not load categories', 'error');
      return;
    }
  }

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  if (expenseCategories.length === 0) {
    showToast('Create an expense category before setting a budget', 'warning');
    return;
  }

  const isEdit = Boolean(existingBudget);
  let submitting = false;

  const bannerError = el('div', { className: 'form-banner-error', hidden: true });
  const categorySelect = el('select', { id: 'budget-category', className: 'select' });
  for (const cat of expenseCategories) {
    categorySelect.appendChild(el('option', { value: String(cat.id), textContent: cat.name }));
  }
  if (existingBudget) {
    categorySelect.value = String(existingBudget.category_id);
    categorySelect.disabled = true;
  }

  const monthInput = el('input', {
    id: 'budget-month',
    type: 'month',
    className: 'input',
    value: existingBudget?.month_year || activeMonth,
  });
  if (isEdit) monthInput.disabled = true;
  const monthErr = el('div', { className: 'field-error' });

  const limitInput = el('input', {
    id: 'budget-limit',
    type: 'number',
    inputMode: 'decimal',
    step: '0.01',
    min: '0.01',
    placeholder: '0.00',
    className: 'input num',
    value: existingBudget ? String(existingBudget.limit_amount) : '',
  });
  const limitErr = el('div', { className: 'field-error' });

  const submitBtn = el('button', {
    type: 'submit',
    className: 'btn btn-primary',
    textContent: isEdit ? 'Update Budget' : 'Save Budget',
  });
  const cancelBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    textContent: 'Cancel',
    onClick: () => closeSheet(),
  });

  const form = el('form', { className: 'form-stack', noValidate: true }, [
    bannerError,
    el('div', { className: 'field' }, [
      el('label', { for: 'budget-category', textContent: 'Expense Category' }),
      categorySelect,
    ]),
    el('div', { className: 'form-row-2' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'budget-month', textContent: 'Month' }),
        monthInput,
        monthErr,
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'budget-limit', textContent: 'Monthly Limit' }),
        limitInput,
        limitErr,
      ]),
    ]),
    el('div', { className: 'sheet-actions' }, [cancelBtn, submitBtn]),
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    bannerError.hidden = true;
    monthErr.textContent = '';
    limitErr.textContent = '';
    limitInput.classList.remove('invalid');
    monthInput.classList.remove('invalid');

    const monthVal = monthInput.value.trim();
    const limitVal = Number(limitInput.value);
    let hasError = false;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthVal)) {
      monthErr.textContent = 'Select a valid YYYY-MM month';
      monthInput.classList.add('invalid');
      hasError = true;
    }

    if (!Number.isFinite(limitVal) || limitVal <= 0) {
      limitErr.textContent = 'Enter a limit > 0';
      limitInput.classList.add('invalid');
      hasError = true;
    }

    if (hasError) return;

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      await api.budgets.upsert({
        category_id: Number(categorySelect.value),
        month_year: monthVal,
        limit_amount: limitVal,
      });
      showToast(isEdit ? 'Budget updated' : 'Budget saved', 'success');
      closeSheet();
      triggerDataRefresh();
    } catch (err) {
      bannerError.textContent = err.message || 'Could not save budget';
      bannerError.hidden = false;
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? 'Update Budget' : 'Save Budget';
    }
  });

  openSheet({
    title: isEdit ? 'Edit Budget' : 'Set Monthly Budget',
    contentEl: form,
  });
}
