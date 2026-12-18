export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, wait = 300) {
  let timer = null;
  function debounced(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, wait);
  }
  debounced.cancel = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return debounced;
}

export function clearNode(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);

  for (const [key, val] of Object.entries(attrs || {})) {
    if (val === undefined || val === null || val === false) continue;

    if (key === 'className') {
      node.className = val;
    } else if (key === 'textContent') {
      node.textContent = val;
    } else if (key === 'dataset' && typeof val === 'object') {
      for (const [dk, dv] of Object.entries(val)) {
        node.dataset[dk] = String(dv);
      }
    } else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key === 'disabled' || key === 'checked' || key === 'selected' || key === 'required') {
      node[key] = Boolean(val);
    } else if (key === 'value') {
      node.value = String(val);
    } else {
      node.setAttribute(key, String(val));
    }
  }

  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }

  return node;
}

export function showToast(message, type = 'info', duration = 3600) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = el('div', { className: `toast ${type}` }, [
    el('span', { textContent: message }),
    el('button', {
      type: 'button',
      className: 'btn-icon',
      'aria-label': 'Dismiss notification',
      textContent: '×',
      onClick: () => dismiss(),
    }),
  ]);

  let removed = false;
  function dismiss() {
    if (removed) return;
    removed = true;
    toast.remove();
  }

  root.appendChild(toast);
  if (duration > 0) {
    setTimeout(dismiss, duration);
  }
}

let activeSheetCleanup = null;

export function closeSheet() {
  if (activeSheetCleanup) {
    activeSheetCleanup();
    activeSheetCleanup = null;
  }
  const root = document.getElementById('modal-root');
  if (root) clearNode(root);
}

export function openSheet({ title, contentEl, onClose }) {
  closeSheet();

  const root = document.getElementById('modal-root');
  if (!root) return;

  const handleClose = () => {
    closeSheet();
    if (typeof onClose === 'function') onClose();
  };

  const closeBtn = el('button', {
    type: 'button',
    className: 'btn-icon',
    'aria-label': 'Close sheet',
    textContent: '✕',
    onClick: handleClose,
  });

  const panel = el(
    'div',
    {
      className: 'sheet-panel',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': title,
    },
    [
      el('div', { className: 'sheet-handle' }),
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', textContent: title }),
        closeBtn,
      ]),
      el('div', { className: 'sheet-body' }, [contentEl]),
    ]
  );

  const backdrop = el(
    'div',
    {
      className: 'sheet-backdrop',
      onClick: (e) => {
        if (e.target === backdrop) handleClose();
      },
    },
    [panel]
  );

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleClose();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  activeSheetCleanup = () => {
    document.removeEventListener('keydown', onKeyDown);
  };

  root.appendChild(backdrop);

  const firstInput = panel.querySelector('input, select, button:not(.btn-icon)');
  if (firstInput) firstInput.focus();
}
