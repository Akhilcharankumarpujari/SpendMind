import { Router } from 'express';
import ExcelJS from 'exceljs';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middleware/validate.js';
import {
  idParamSchema,
  transactionExportQuerySchema,
  transactionQuerySchema,
  transactionSchema,
} from '../schemas/index.js';

const router = Router();

router.use(requireAuth);

const SORT_SQL = {
  date_desc: 't.transaction_date DESC, t.id DESC',
  date_asc: 't.transaction_date ASC, t.id ASC',
  amount_desc: 't.amount DESC, t.transaction_date DESC, t.id DESC',
  amount_asc: 't.amount ASC, t.transaction_date DESC, t.id DESC',
};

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

function escapeLike(str) {
  return str.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function buildTransactionFilters(userId, query) {
  const conditions = ['t.user_id = ?'];
  const params = [userId];

  if (query.month) {
    const { start, end } = getMonthBounds(query.month);
    conditions.push('t.transaction_date >= ? AND t.transaction_date <= ?');
    params.push(start, end);
  }

  if (query.type) {
    conditions.push('t.type = ?');
    params.push(query.type);
  }

  if (query.categoryId) {
    conditions.push('t.category_id = ?');
    params.push(query.categoryId);
  }

  if (query.paymentMethod) {
    conditions.push('t.payment_method = ?');
    params.push(query.paymentMethod);
  }

  if (query.search) {
    const pattern = `%${escapeLike(query.search)}%`;
    conditions.push("(t.description LIKE ? ESCAPE '\\\\' OR c.name LIKE ? ESCAPE '\\\\')");
    params.push(pattern, pattern);
  }

  return {
    whereSql: conditions.join(' AND '),
    params,
  };
}

function sanitizeCsvCell(value) {
  const str = value == null ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function parseUtcDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

async function assertAccessibleCategory(userId, categoryId, expectedType) {
  const [rows] = await pool.execute(
    'SELECT id, type, name, color, icon FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?) LIMIT 1',
    [categoryId, userId]
  );

  if (rows.length === 0) {
    const err = new Error('Selected category was not found');
    err.statusCode = 400;
    throw err;
  }

  if (rows[0].type !== expectedType) {
    const err = new Error(`Category "${rows[0].name}" is for ${rows[0].type} transactions, not ${expectedType}`);
    err.statusCode = 400;
    throw err;
  }

  return rows[0];
}

async function fetchTransactionById(userId, txId) {
  const [rows] = await pool.execute(
    `SELECT t.id, t.user_id, t.category_id, t.type, t.amount, t.description,
            t.payment_method, t.transaction_date, t.created_at, t.updated_at,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.id = ? AND t.user_id = ?
     LIMIT 1`,
    [txId, userId]
  );
  return rows[0] || null;
}

router.get('/', validateQuery(transactionQuerySchema), async (req, res) => {
  const query = res.locals.query;
  const { whereSql, params } = buildTransactionFilters(req.user.id, query);
  const orderSql = SORT_SQL[query.sort] || SORT_SQL.date_desc;

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE ${whereSql}`,
    params
  );

  const total = Number(countRows[0].total || 0);
  const limit = query.limit;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(query.page, totalPages);
  const offset = (page - 1) * limit;

  const [rows] = await pool.query(
    `SELECT t.id, t.user_id, t.category_id, t.type, t.amount, t.description,
            t.payment_method, t.transaction_date, t.created_at, t.updated_at,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE ${whereSql}
     ORDER BY ${orderSql}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return res.status(200).json({
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
});

router.get('/export', validateQuery(transactionExportQuerySchema), async (req, res) => {
  const query = res.locals.query;
  const { whereSql, params } = buildTransactionFilters(req.user.id, query);
  const orderSql = SORT_SQL[query.sort] || SORT_SQL.date_desc;

  const [rows] = await pool.execute(
    `SELECT t.id,
            DATE_FORMAT(t.transaction_date, '%Y-%m-%d') AS transaction_date,
            t.type,
            c.name AS category_name,
            t.description,
            t.payment_method,
            t.amount
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE ${whereSql}
     ORDER BY ${orderSql}`,
    params
  );

  const fileSuffix = query.month ? query.month : 'all';

  if (query.format === 'csv') {
    const headers = ['ID', 'Date', 'Type', 'Category', 'Description', 'Payment Method', 'Amount'];
    const lines = [headers.join(',')];

    for (const row of rows) {
      lines.push(
        [
          sanitizeCsvCell(row.id),
          sanitizeCsvCell(row.transaction_date),
          sanitizeCsvCell(row.type),
          sanitizeCsvCell(row.category_name),
          sanitizeCsvCell(row.description || ''),
          sanitizeCsvCell(row.payment_method),
          sanitizeCsvCell(Number(row.amount).toFixed(2)),
        ].join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="spendmind-transactions-${fileSuffix}.csv"`
    );
    return res.status(200).send(lines.join('\r\n') + '\r\n');
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SpendMind';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Transactions', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Date', key: 'date', width: 15 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'Category', key: 'category', width: 20 },
    { header: 'Description', key: 'description', width: 30 },
    { header: 'Payment Method', key: 'payment_method', width: 18 },
    { header: 'Amount', key: 'amount', width: 15 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });
  sheet.getCell('G1').alignment = { vertical: 'middle', horizontal: 'right' };

  sheet.getColumn('date').numFmt = 'dd-mm-yyyy';
  sheet.getColumn('amount').numFmt = '#,##0.00';

  for (const row of rows) {
    const utcDate = parseUtcDate(row.transaction_date);
    sheet.addRow({
      id: Number(row.id),
      date: utcDate || row.transaction_date,
      type: row.type,
      category: row.category_name,
      description: row.description || '',
      payment_method: row.payment_method,
      amount: Number(row.amount),
    });
  }

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="spendmind-transactions-${fileSuffix}.xlsx"`
  );
  await workbook.xlsx.write(res);
  return res.end();
});

router.post('/', validateBody(transactionSchema), async (req, res) => {
  const { category_id, type, amount, description, payment_method, transaction_date } =
    res.locals.body;

  await assertAccessibleCategory(req.user.id, category_id, type);

  const [result] = await pool.execute(
    `INSERT INTO transactions
       (user_id, category_id, type, amount, description, payment_method, transaction_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, category_id, type, amount, description, payment_method, transaction_date]
  );

  const created = await fetchTransactionById(req.user.id, result.insertId);
  return res.status(201).json(created);
});

router.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(transactionSchema),
  async (req, res) => {
    const { id } = res.locals.params;
    const { category_id, type, amount, description, payment_method, transaction_date } =
      res.locals.body;

    const existing = await fetchTransactionById(req.user.id, id);
    if (!existing) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    await assertAccessibleCategory(req.user.id, category_id, type);

    await pool.execute(
      `UPDATE transactions
       SET category_id = ?, type = ?, amount = ?, description = ?,
           payment_method = ?, transaction_date = ?
       WHERE id = ? AND user_id = ?`,
      [category_id, type, amount, description, payment_method, transaction_date, id, req.user.id]
    );

    const updated = await fetchTransactionById(req.user.id, id);
    return res.status(200).json(updated);
  }
);

router.delete('/:id', validateParams(idParamSchema), async (req, res) => {
  const { id } = res.locals.params;

  const [result] = await pool.execute(
    'DELETE FROM transactions WHERE id = ? AND user_id = ?',
    [id, req.user.id]
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  return res.status(200).json({ deleted: true, id });
});

export default router;
