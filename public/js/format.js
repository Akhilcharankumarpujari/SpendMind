const LOCALE_BY_CURRENCY = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
};

const formatters = new Map();

function getCurrencyFormatter(currencyCode = 'INR') {
  const code = LOCALE_BY_CURRENCY[currencyCode] ? currencyCode : 'INR';
  if (!formatters.has(code)) {
    formatters.set(
      code,
      new Intl.NumberFormat(LOCALE_BY_CURRENCY[code], {
        style: 'currency',
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }
  return formatters.get(code);
}

export function formatCurrency(amount, currencyCode = 'INR') {
  const num = Number(amount || 0);
  return getCurrencyFormatter(currencyCode).format(Number.isFinite(num) ? num : 0);
}

export function formatCompactCurrency(amount, currencyCode = 'INR') {
  const num = Number(amount || 0);
  const code = LOCALE_BY_CURRENCY[currencyCode] ? currencyCode : 'INR';
  return new Intl.NumberFormat(LOCALE_BY_CURRENCY[code], {
    style: 'currency',
    currency: code,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return String(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

function toLocalIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDate() {
  return toLocalIsoDate(new Date());
}

export function getYesterdayDate() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toLocalIsoDate(d);
}

export function formatDateGroupLabel(dateStr) {
  const key = String(dateStr || '').slice(0, 10);
  if (key === getTodayDate()) return 'Today';
  if (key === getYesterdayDate()) return 'Yesterday';
  return formatDate(key);
}

export function groupTransactionsByDate(transactions) {
  const groups = [];
  const map = new Map();

  for (const tx of transactions) {
    const dateKey = String(tx.transaction_date || '').slice(0, 10);
    if (!map.has(dateKey)) {
      const group = {
        dateKey,
        label: formatDateGroupLabel(dateKey),
        items: [],
        netTotal: 0,
      };
      map.set(dateKey, group);
      groups.push(group);
    }
    const g = map.get(dateKey);
    g.items.push(tx);
    const amt = Number(tx.amount || 0);
    g.netTotal += tx.type === 'income' ? amt : -amt;
  }

  return groups;
}

export function formatMonthLabel(monthStr, style = 'short') {
  const [y, m] = String(monthStr).split('-').map(Number);
  if (!y || !m) return monthStr;
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function shiftMonth(monthStr, delta) {
  const [y, m] = String(monthStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  const nextY = dt.getUTCFullYear();
  const nextM = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${nextY}-${nextM}`;
}

export function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function formatPaymentMethod(method) {
  const map = {
    upi: 'UPI',
    card: 'Card',
    cash: 'Cash',
    bank: 'Bank Transfer',
  };
  return map[method] || String(method || '').toUpperCase();
}
