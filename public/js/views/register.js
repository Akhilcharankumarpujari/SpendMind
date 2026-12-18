import { api } from '../api.js';
import { el, showToast } from '../dom.js';
import { brandLogo } from '../icons.js';
import { navigate } from '../router.js';
import { setState } from '../store.js';

export function renderRegisterView(container) {
  let submitting = false;

  const bannerError = el('div', { className: 'form-banner-error', hidden: true });
  const nameInput = el('input', {
    id: 'reg-name',
    type: 'text',
    autocomplete: 'name',
    maxLength: '100',
    placeholder: 'Alex Sharma',
    className: 'input',
  });
  const nameErr = el('div', { className: 'field-error' });

  const emailInput = el('input', {
    id: 'reg-email',
    type: 'email',
    autocomplete: 'email',
    placeholder: 'you@example.com',
    className: 'input',
  });
  const emailErr = el('div', { className: 'field-error' });

  const passwordInput = el('input', {
    id: 'reg-password',
    type: 'password',
    autocomplete: 'new-password',
    placeholder: 'Minimum 8 characters',
    className: 'input',
  });
  const passwordErr = el('div', { className: 'field-error' });

  const submitBtn = el('button', {
    type: 'submit',
    className: 'btn btn-primary btn-block',
    textContent: 'Create Account',
  });

  const loginLink = el('a', {
    href: '/login',
    textContent: 'Sign in',
    onClick: (e) => {
      e.preventDefault();
      navigate('/login');
    },
  });

  const form = el('form', { className: 'form-stack', noValidate: true }, [
    bannerError,
    el('div', { className: 'field' }, [
      el('label', { for: 'reg-name', textContent: 'Full Name' }),
      nameInput,
      nameErr,
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'reg-email', textContent: 'Email' }),
      emailInput,
      emailErr,
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'reg-password', textContent: 'Password' }),
      passwordInput,
      passwordErr,
    ]),
    submitBtn,
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    bannerError.hidden = true;
    nameErr.textContent = '';
    emailErr.textContent = '';
    passwordErr.textContent = '';
    nameInput.classList.remove('invalid');
    emailInput.classList.remove('invalid');
    passwordInput.classList.remove('invalid');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasError = false;

    if (!name) {
      nameErr.textContent = 'Enter your name';
      nameInput.classList.add('invalid');
      hasError = true;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      emailErr.textContent = 'Enter a valid email address';
      emailInput.classList.add('invalid');
      hasError = true;
    }
    if (password.length < 8) {
      passwordErr.textContent = 'Password must be at least 8 characters';
      passwordInput.classList.add('invalid');
      hasError = true;
    }
    if (hasError) return;

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const user = await api.auth.register({ name, email, password });
      const categories = await api.categories.list();
      setState({ user, categories, authChecked: true });
      showToast('Account created successfully', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      bannerError.textContent = err.message || 'Registration failed';
      bannerError.hidden = false;
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });

  const card = el('div', { className: 'auth-card' }, [
    el('div', { className: 'auth-header' }, [
      el('div', { className: 'brand-mark' }, [
        brandLogo('brand-logo-lg'),
        el('span', { textContent: 'SpendMind' }),
      ]),
      el('h1', { className: 'auth-title', textContent: 'Create your account' }),
      el('p', { className: 'auth-subtitle', textContent: 'Track daily spending with clarity.' }),
    ]),
    form,
    el('div', { className: 'auth-footer' }, ['Already have an account? ', loginLink]),
  ]);

  container.appendChild(el('div', { className: 'auth-page' }, [card]));
  return () => {};
}
