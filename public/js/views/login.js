import { api } from '../api.js';
import { el, showToast } from '../dom.js';
import { brandLogo } from '../icons.js';
import { navigate } from '../router.js';
import { setState } from '../store.js';

export function renderLoginView(container) {
  let submitting = false;

  const bannerError = el('div', { className: 'form-banner-error', hidden: true });
  const emailInput = el('input', {
    id: 'login-email',
    type: 'email',
    autocomplete: 'email',
    placeholder: 'you@example.com',
    className: 'input',
  });
  const emailErr = el('div', { className: 'field-error' });

  const passwordInput = el('input', {
    id: 'login-password',
    type: 'password',
    autocomplete: 'current-password',
    placeholder: 'Enter your password',
    className: 'input',
  });
  const passwordErr = el('div', { className: 'field-error' });

  const params = new URLSearchParams(window.location.search);
  if (params.get('demo') === '1') {
    emailInput.value = 'demo@spendmind.app';
    passwordInput.value = 'Demo@12345';
  }

  const submitBtn = el('button', {
    type: 'submit',
    className: 'btn btn-primary btn-block',
    textContent: 'Sign In',
  });

  const fillDemoBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    textContent: 'Fill Demo',
    onClick: () => {
      emailInput.value = 'demo@spendmind.app';
      passwordInput.value = 'Demo@12345';
      emailErr.textContent = '';
      passwordErr.textContent = '';
      bannerError.hidden = true;
    },
  });

  const registerLink = el('a', {
    href: '/register',
    textContent: 'Create an account',
    onClick: (e) => {
      e.preventDefault();
      navigate('/register');
    },
  });

  const form = el('form', { className: 'form-stack', noValidate: true }, [
    bannerError,
    el('div', { className: 'field' }, [
      el('label', { for: 'login-email', textContent: 'Email' }),
      emailInput,
      emailErr,
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'login-password', textContent: 'Password' }),
      passwordInput,
      passwordErr,
    ]),
    submitBtn,
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    bannerError.hidden = true;
    emailErr.textContent = '';
    passwordErr.textContent = '';
    emailInput.classList.remove('invalid');
    passwordInput.classList.remove('invalid');

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasError = false;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      emailErr.textContent = 'Enter a valid email address';
      emailInput.classList.add('invalid');
      hasError = true;
    }
    if (!password) {
      passwordErr.textContent = 'Enter your password';
      passwordInput.classList.add('invalid');
      hasError = true;
    }
    if (hasError) return;

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      const user = await api.auth.login({ email, password });
      const categories = await api.categories.list();
      setState({ user, categories, authChecked: true });
      showToast(`Welcome back, ${user.name}`, 'success');
      navigate('/', { replace: true });
    } catch (err) {
      bannerError.textContent = err.message || 'Sign in failed';
      bannerError.hidden = false;
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });

  const card = el('div', { className: 'auth-card' }, [
    el('div', { className: 'auth-header' }, [
      el('div', { className: 'brand-mark' }, [
        brandLogo('brand-logo-lg'),
        el('span', { textContent: 'SpendMind' }),
      ]),
      el('h1', { className: 'auth-title', textContent: 'Welcome back' }),
      el('p', {
        className: 'auth-subtitle',
        textContent: 'Track daily spending with clarity.',
      }),
    ]),
    el('div', { className: 'demo-hint' }, [
      el('div', {}, [
        el('div', { textContent: 'Seeded demo account:' }),
        el('code', { textContent: 'demo@spendmind.app / Demo@12345' }),
      ]),
      fillDemoBtn,
    ]),
    form,
    el('div', { className: 'auth-footer' }, ['New here? ', registerLink]),
  ]);

  container.appendChild(el('div', { className: 'auth-page' }, [card]));
  return () => {};
}
