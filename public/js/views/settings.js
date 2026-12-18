import { api } from '../api.js';
import { el, showToast } from '../dom.js';
import { getState, setState } from '../store.js';

export function renderSettingsView(container) {
  const { user } = getState();
  let submitting = false;

  const bannerError = el('div', { className: 'form-banner-error', hidden: true });
  const nameInput = el('input', {
    id: 'settings-name',
    type: 'text',
    maxLength: '100',
    className: 'input',
    value: user?.name || '',
  });
  const nameErr = el('div', { className: 'field-error' });

  const emailInput = el('input', {
    id: 'settings-email',
    type: 'email',
    className: 'input',
    value: user?.email || '',
    disabled: true,
  });

  const currencySelect = el('select', { id: 'settings-currency', className: 'select' }, [
    el('option', { value: 'INR', textContent: 'INR — Indian Rupee (₹)' }),
    el('option', { value: 'USD', textContent: 'USD — US Dollar ($)' }),
    el('option', { value: 'EUR', textContent: 'EUR — Euro (€)' }),
    el('option', { value: 'GBP', textContent: 'GBP — British Pound (£)' }),
  ]);
  currencySelect.value = user?.currency_code || 'INR';

  const submitBtn = el('button', {
    type: 'submit',
    className: 'btn btn-primary btn-block',
    textContent: 'Save Preferences',
  });

  const form = el('form', { className: 'form-stack', noValidate: true }, [
    bannerError,
    el('div', { className: 'field' }, [
      el('label', { for: 'settings-name', textContent: 'Display Name' }),
      nameInput,
      nameErr,
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'settings-email', textContent: 'Email Address' }),
      emailInput,
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'settings-currency', textContent: 'Display Currency' }),
      currencySelect,
    ]),
    el('div', {}, [submitBtn]),
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    bannerError.hidden = true;
    nameErr.textContent = '';
    nameInput.classList.remove('invalid');

    const name = nameInput.value.trim();
    const currency_code = currencySelect.value;

    if (!name) {
      nameErr.textContent = 'Display name cannot be empty';
      nameInput.classList.add('invalid');
      return;
    }

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const updatedUser = await api.auth.updateMe({ name, currency_code });
      setState({ user: updatedUser });
      showToast('Settings saved', 'success');
    } catch (err) {
      bannerError.textContent = err.message || 'Could not update settings';
      bannerError.hidden = false;
    } finally {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Preferences';
    }
  });

  const card = el('section', { className: 'card' }, [
    el('div', { className: 'card-header' }, [
      el('div', {}, [
        el('h2', { className: 'card-title', textContent: 'Profile & Currency Preferences' }),
        el('p', {
          className: 'card-subtitle',
          textContent: 'Changes apply immediately across all charts, KPIs, and tables.',
        }),
      ]),
    ]),
    form,
  ]);

  container.appendChild(el('div', { className: 'settings-grid' }, [card]));
  return () => {};
}
