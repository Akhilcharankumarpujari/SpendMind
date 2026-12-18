import { Router } from 'express';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middleware/validate.js';
import {
  budgetUpsertSchema,
  getCurrentMonthYear,
  idParamSchema,
  monthQuerySchema,
} from '../schemas/index.js';

const router = Router();

router.use(requireAuth);

function getMonthBounds(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, '0');
  const dd = String(lastDay).padStart(2, '0');
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${dd}`,
  };
}

function mapBudgetRow(row) {
  const limitAmount = Number(row.limit_amount);
  const spent = Number(row.spent || 0);
  const percentUsed =
    limitAmount > 0 ? Math.round((spent / limitAmount) * 1000) / 10 : 0;

  let status = 'ok';
  if (percentUsed >= 100) {
    status = 'exceeded';
  } else if (percentUsed >= 80) {
    status = 'warning';
  }

  return {
    id: row.id,
    category_id: row.category_id,
    category_name: row.category_name,
    category_color: row.category_color,
    category_icon: row.category_icon,
    month_year: row.month_year,
    limit_amount: limitAmount,
    spent,
    remaining: Math.round((limitAmount - spent) * 100) / 100,
    percentUsed,
    status,
  };
}

router.get('/', validateQuery(monthQuerySchema), async (req, res) => {
  const month = res.locals.query.month || getCurrentMonthYear();
  const { start, end } = getMonthBounds(month);

  const [rows] = await pool.execute(
    `SELECT b.id, b.category_id, b.month_year, b.limit_amount,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
            COALESCE(SUM(t.amount), 0) AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     LEFT JOIN transactions t
       ON t.user_id = b.user_id
       AND t.category_id = b.category_id
       AND t.type = 'expense'
       AND t.transaction_date >= ?
       AND t.transaction_date <= ?
     WHERE b.user_id = ? AND b.month_year = ?
     GROUP BY b.id, b.category_id, b.month_year, b.limit_amount, c.name, c.color, c.icon
     ORDER BY c.name ASC`,
    [start, end, req.user.id, month]
  );

  return res.status(200).json(rows.map(mapBudgetRow));
});

router.put('/', validateBody(budgetUpsertSchema), async (req, res) => {
  const { category_id, month_year, limit_amount } = res.locals.body;

  const [catRows] = await pool.execute(
    'SELECT id, type, name FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?) LIMIT 1',
    [category_id, req.user.id]
  );

  if (catRows.length === 0) {
    return res.status(400).json({ error: 'Selected category was not found' });
  }

  if (catRows[0].type !== 'expense') {
    return res.status(400).json({
      error: 'Budgets can only be set for expense categories',
    });
  }

  await pool.execute(
    `INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE limit_amount = VALUES(limit_amount)`,
    [req.user.id, category_id, month_year, limit_amount]
  );

  const { start, end } = getMonthBounds(month_year);
  const [rows] = await pool.execute(
    `SELECT b.id, b.category_id, b.month_year, b.limit_amount,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
            COALESCE(SUM(t.amount), 0) AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     LEFT JOIN transactions t
       ON t.user_id = b.user_id
       AND t.category_id = b.category_id
       AND t.type = 'expense'
       AND t.transaction_date >= ?
       AND t.transaction_date <= ?
     WHERE b.user_id = ? AND b.category_id = ? AND b.month_year = ?
     GROUP BY b.id, b.category_id, b.month_year, b.limit_amount, c.name, c.color, c.icon
     LIMIT 1`,
    [start, end, req.user.id, category_id, month_year]
  );

  return res.status(200).json(mapBudgetRow(rows[0]));
});

router.delete('/:id', validateParams(idParamSchema), async (req, res) => {
  const { id } = res.locals.params;

  const [result] = await pool.execute(
    'DELETE FROM budgets WHERE id = ? AND user_id = ?',
    [id, req.user.id]
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Budget not found' });
  }

  return res.status(200).json({ deleted: true, id });
});

export default router;
