import { closeSheet, el, openSheet } from '../dom.js';

export function openConfirmSheet({
  title = 'Confirm Delete',
  message = 'Are you sure you want to delete this item? This action cannot be undone.',
  confirmLabel = 'Delete',
  onConfirm,
}) {
  let busy = false;
  const errorBox = el('div', { className: 'form-banner-error', hidden: true });
  const confirmBtn = el('button', {
    type: 'button',
    className: 'btn btn-danger',
    textContent: confirmLabel,
  });
  const cancelBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    textContent: 'Cancel',
    onClick: () => closeSheet(),
  });

  confirmBtn.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Deleting...';
    errorBox.hidden = true;

    try {
      await onConfirm();
      closeSheet();
    } catch (err) {
      errorBox.textContent = err?.message || 'Delete failed';
      errorBox.hidden = false;
      busy = false;
      confirmBtn.disabled = false;
      confirmBtn.textContent = confirmLabel;
    }
  });

  const content = el('div', { className: 'form-stack' }, [
    el('p', { textContent: message }),
    errorBox,
    el('div', { className: 'sheet-actions' }, [cancelBtn, confirmBtn]),
  ]);

  openSheet({ title, contentEl: content });
}
