import { z } from 'zod';

const emptyToUndefined = (val) => (val === '' || val === null ? undefined : val);

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function getCurrentMonthYear() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export const monthYearRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
export const TRANSACTION_TYPES = ['expense', 'income'];
export const PAYMENT_METHODS = ['upi', 'card', 'cash', 'bank'];

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters'),
  email: z.string().trim().toLowerCase().pipe(z.email('Please enter a valid email address')).refine((v) => v.length <= 255, 'Email is too long'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Please enter a valid email address')),
  password: z.string().min(1, 'Password is required').max(128),
});

export const updateMeSchema = z
  .object({
    name: z.string().trim().min(1, 'Name cannot be empty').max(100).optional(),
    currency_code: z.enum(CURRENCIES).optional(),
  })
  .refine((data) => data.name !== undefined || data.currency_code !== undefined, {
    message: 'Provide at least name or currency_code to update',
  });

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(60, 'Category name must be at most 60 characters'),
  type: z.enum(TRANSACTION_TYPES),
  color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex code like #38BDF8'),
  icon: z.string().trim().min(1, 'Icon is required').max(40).regex(/^[a-z0-9-]+$/, 'Invalid icon identifier'),
});

export const transactionSchema = z.object({
  category_id: z.coerce.number().int().positive('Please select a category'),
  type: z.enum(TRANSACTION_TYPES),
  amount: z.coerce
    .number({ message: 'Amount must be a number' })
    .finite('Amount must be finite')
    .positive('Amount must be greater than 0')
    .max(999999999.99, 'Amount exceeds maximum allowed value')
    .transform((n) => Math.round(n * 100) / 100),
  description: z.string().trim().max(255, 'Description must be at most 255 characters').optional().default(''),
  payment_method: z.enum(PAYMENT_METHODS).default('upi'),
  transaction_date: z
    .string()
    .trim()
    .refine(isValidCalendarDate, 'Date must be a valid YYYY-MM-DD date'),
});

export const transactionQuerySchema = z.object({
  month: z.preprocess(
    emptyToUndefined,
    z.string().regex(monthYearRegex, 'Month must be in YYYY-MM format').optional()
  ),
  type: z.preprocess(emptyToUndefined, z.enum(TRANSACTION_TYPES).optional()),
  categoryId: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().optional()
  ),
  paymentMethod: z.preprocess(emptyToUndefined, z.enum(PAYMENT_METHODS).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).default(15)),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(['date_desc', 'date_asc', 'amount_desc', 'amount_asc']).default('date_desc')
  ),
});

export const transactionExportQuerySchema = z.object({
  month: z.preprocess(
    emptyToUndefined,
    z.string().regex(monthYearRegex, 'Month must be in YYYY-MM format').optional()
  ),
  type: z.preprocess(emptyToUndefined, z.enum(TRANSACTION_TYPES).optional()),
  categoryId: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().optional()
  ),
  paymentMethod: z.preprocess(emptyToUndefined, z.enum(PAYMENT_METHODS).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(['date_desc', 'date_asc', 'amount_desc', 'amount_asc']).default('date_desc')
  ),
  format: z.preprocess(emptyToUndefined, z.enum(['xlsx', 'csv']).default('xlsx')),
});

export const monthQuerySchema = z.object({
  month: z.preprocess(
    emptyToUndefined,
    z.string().regex(monthYearRegex, 'Month must be in YYYY-MM format').optional()
  ),
});

export const budgetUpsertSchema = z.object({
  category_id: z.coerce.number().int().positive('Please select a category'),
  month_year: z.string().trim().regex(monthYearRegex, 'Month must be in YYYY-MM format'),
  limit_amount: z.coerce
    .number({ message: 'Budget limit must be a number' })
    .finite('Budget limit must be finite')
    .positive('Budget limit must be greater than 0')
    .max(999999999.99, 'Budget limit exceeds maximum allowed value')
    .transform((n) => Math.round(n * 100) / 100),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid resource ID'),
});
