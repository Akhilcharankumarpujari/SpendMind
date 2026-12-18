import { Router } from 'express';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { categorySchema, idParamSchema } from '../schemas/index.js';

const router = Router();

router.use(requireAuth);

function mapCategoryRow(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    type: row.type,
    color: row.color,
    icon: row.icon,
    is_default: row.user_id === null,
  };
}

router.get('/', async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, user_id, name, type, color, icon
     FROM categories
     WHERE user_id IS NULL OR user_id = ?
     ORDER BY type ASC, (user_id IS NULL) DESC, name ASC`,
    [req.user.id]
  );

  return res.status(200).json(rows.map(mapCategoryRow));
});

router.post('/', validateBody(categorySchema), async (req, res) => {
  const { name, type, color, icon } = res.locals.body;

  const [existing] = await pool.execute(
    `SELECT id FROM categories
     WHERE (user_id IS NULL OR user_id = ?)
       AND LOWER(name) = LOWER(?)
       AND type = ?
     LIMIT 1`,
    [req.user.id, name, type]
  );

  if (existing.length > 0) {
    return res.status(409).json({
      error: `A ${type} category named "${name}" already exists`,
    });
  }

  const [result] = await pool.execute(
    'INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, name, type, color, icon]
  );

  return res.status(201).json({
    id: result.insertId,
    user_id: req.user.id,
    name,
    type,
    color,
    icon,
    is_default: false,
  });
});

router.delete('/:id', validateParams(idParamSchema), async (req, res) => {
  const { id } = res.locals.params;

  const [rows] = await pool.execute(
    'SELECT id, user_id FROM categories WHERE id = ? LIMIT 1',
    [id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Category not found' });
  }

  const category = rows[0];
  if (category.user_id === null) {
    return res.status(403).json({ error: 'Global default categories cannot be deleted' });
  }

  if (Number(category.user_id) !== Number(req.user.id)) {
    return res.status(404).json({ error: 'Category not found' });
  }

  const [txRefs] = await pool.execute(
    'SELECT COUNT(*) AS cnt FROM transactions WHERE user_id = ? AND category_id = ?',
    [req.user.id, id]
  );
  if (txRefs[0].cnt > 0) {
    return res.status(409).json({
      error: `Cannot delete category: ${txRefs[0].cnt} transaction(s) still reference it`,
    });
  }

  const [budgetRefs] = await pool.execute(
    'SELECT COUNT(*) AS cnt FROM budgets WHERE user_id = ? AND category_id = ?',
    [req.user.id, id]
  );
  if (budgetRefs[0].cnt > 0) {
    return res.status(409).json({
      error: `Cannot delete category: ${budgetRefs[0].cnt} budget(s) still reference it`,
    });
  }

  await pool.execute(
    'DELETE FROM categories WHERE id = ? AND user_id = ?',
    [id, req.user.id]
  );

  return res.status(200).json({ deleted: true, id });
});

export default router;
