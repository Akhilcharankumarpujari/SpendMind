import { Router } from 'express';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';
import { getCurrentMonthYear, monthQuerySchema } from '../schemas/index.js';

const router = Router();

router.use(requireAuth);

function getMonthMeta(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, '0');
  const dd = String(daysInMonth).padStart(2, '0');

  const prevDate = new Date(year, month - 2, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonthNum = prevDate.getMonth() + 1;
  const prevDays = new Date(prevYear, prevMonthNum, 0).getDate();
  const prevMm = String(prevMonthNum).padStart(2, '0');

  return {
    month: monthStr,
    daysInMonth,
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${dd}`,
    prevStart: `${prevYear}-${prevMm}-01`,
    prevEnd: `${prevYear}-${prevMm}-${String(prevDays).padStart(2, '0')}`,
  };
}

function calcDeltaPct(currentVal, prevVal) {
  if (prevVal === 0 && currentVal === 0) return 0;
  if (prevVal === 0) return null;
  return Math.round(((currentVal - prevVal) / prevVal) * 1000) / 10;
}

router.get('/', validateQuery(monthQuerySchema), async (req, res) => {
  const month = res.locals.query.month || getCurrentMonthYear();
  const meta = getMonthMeta(month);

  const [curTotalsRows] = await pool.execute(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS totalIncome,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS totalExpense,
       COUNT(*) AS transactionCount
     FROM transactions
     WHERE user_id = ? AND transaction_date >= ? AND transaction_date <= ?`,
    [req.user.id, meta.start, meta.end]
  );

  const [prevTotalsRows] = await pool.execute(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS prevIncome,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS prevExpense
     FROM transactions
     WHERE user_id = ? AND transaction_date >= ? AND transaction_date <= ?`,
    [req.user.id, meta.prevStart, meta.prevEnd]
  );

  const totalIncome = Number(curTotalsRows[0].totalIncome || 0);
  const totalExpense = Number(curTotalsRows[0].totalExpense || 0);
  const transactionCount = Number(curTotalsRows[0].transactionCount || 0);
  const netBalance = Math.round((totalIncome - totalExpense) * 100) / 100;
  const savingsRate =
    totalIncome > 0
      ? Math.round(((totalIncome - totalExpense) / totalIncome) * 1000) / 10
      : 0;

  const prevIncome = Number(prevTotalsRows[0].prevIncome || 0);
  const prevExpense = Number(prevTotalsRows[0].prevExpense || 0);

  const incomeDeltaPct = calcDeltaPct(totalIncome, prevIncome);
  const expenseDeltaPct = calcDeltaPct(totalExpense, prevExpense);

  // Category breakdown (expenses)
  const [catRows] = await pool.execute(
    `SELECT c.id, c.name, c.color, c.icon, COALESCE(SUM(t.amount), 0) AS total
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.user_id = ?
       AND t.type = 'expense'
       AND t.transaction_date >= ?
       AND t.transaction_date <= ?
     GROUP BY c.id, c.name, c.color, c.icon
     ORDER BY total DESC`,
    [req.user.id, meta.start, meta.end]
  );

  const categoryBreakdown = catRows.map((row) => {
    const total = Number(row.total || 0);
    return {
      categoryId: row.id,
      name: row.name,
      color: row.color,
      icon: row.icon,
      total,
      percent: totalExpense > 0 ? Math.round((total / totalExpense) * 1000) / 10 : 0,
    };
  });

  // Daily income vs expense across every day of the month
  const [dailyRows] = await pool.execute(
    `SELECT DAY(transaction_date) AS dayNum,
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ? AND transaction_date >= ? AND transaction_date <= ?
     GROUP BY DAY(transaction_date)
     ORDER BY dayNum ASC`,
    [req.user.id, meta.start, meta.end]
  );

  const dailyMap = new Map();
  for (const row of dailyRows) {
    dailyMap.set(Number(row.dayNum), {
      income: Number(row.income || 0),
      expense: Number(row.expense || 0),
    });
  }

  const [yr, mo] = meta.month.split('-');
  const dailyCashflow = [];
  for (let d = 1; d <= meta.daysInMonth; d++) {
    const entry = dailyMap.get(d) || { income: 0, expense: 0 };
    dailyCashflow.push({
      day: d,
      date: `${yr}-${mo}-${String(d).padStart(2, '0')}`,
      income: entry.income,
      expense: entry.expense,
    });
  }

  // 5 most recent transactions in the active month
  const [recentTransactions] = await pool.execute(
    `SELECT t.id, t.category_id, t.type, t.amount, t.description,
            t.payment_method, t.transaction_date,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.user_id = ? AND t.transaction_date >= ? AND t.transaction_date <= ?
     ORDER BY t.transaction_date DESC, t.id DESC
     LIMIT 5`,
    [req.user.id, meta.start, meta.end]
  );

  return res.status(200).json({
    month: meta.month,
    totalIncome,
    totalExpense,
    netBalance,
    savingsRate,
    transactionCount,
    incomeDeltaPct,
    expenseDeltaPct,
    categoryBreakdown,
    dailyCashflow,
    recentTransactions,
  });
});

export default router;
