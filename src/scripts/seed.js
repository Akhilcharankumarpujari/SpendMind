import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', type: 'expense', color: '#E11D48', icon: 'utensils' },
  { name: 'Transport', type: 'expense', color: '#0D9488', icon: 'car' },
  { name: 'Bills & Utilities', type: 'expense', color: '#D97706', icon: 'zap' },
  { name: 'Shopping', type: 'expense', color: '#7C3AED', icon: 'bag' },
  { name: 'Health', type: 'expense', color: '#059669', icon: 'heart' },
  { name: 'Salary', type: 'income', color: '#059669', icon: 'briefcase' },
  { name: 'Freelance', type: 'income', color: '#0284C7', icon: 'laptop' },
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatMonthYear(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

function formatDate(year, monthIndex, day) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const clamped = Math.max(1, Math.min(day, daysInMonth));
  return `${year}-${pad2(monthIndex + 1)}-${pad2(clamped)}`;
}

async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Idempotent global default categories
    for (const cat of DEFAULT_CATEGORIES) {
      await conn.execute(
        `INSERT INTO categories (user_id, name, type, color, icon)
         SELECT NULL, ?, ?, ?, ?
         WHERE NOT EXISTS (
           SELECT 1 FROM categories WHERE user_id IS NULL AND name = ? AND type = ?
         )`,
        [cat.name, cat.type, cat.color, cat.icon, cat.name, cat.type]
      );
    }

    // 2. Idempotent demo account
    const demoEmail = 'demo@spendmind.app';
    const [existingUsers] = await conn.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [demoEmail]
    );

    let userId;
    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
    } else {
      const passwordHash = await bcrypt.hash('Demo@12345', 12);
      const [userResult] = await conn.execute(
        'INSERT INTO users (name, email, password_hash, currency_code) VALUES (?, ?, ?, ?)',
        ['Demo User', demoEmail, passwordHash, 'INR']
      );
      userId = userResult.insertId;
    }

    // 3. Load category IDs
    const [catRows] = await conn.execute(
      'SELECT id, name, type FROM categories WHERE user_id IS NULL OR user_id = ?',
      [userId]
    );
    const catMap = new Map();
    for (const row of catRows) {
      catMap.set(`${row.type}:${row.name}`, row.id);
    }

    // 4. Seed ~26 realistic transactions across current and previous month
    const [txCountRows] = await conn.execute(
      'SELECT COUNT(*) AS cnt FROM transactions WHERE user_id = ?',
      [userId]
    );

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonthIdx = now.getMonth();
    const todayDay = now.getDate();

    const prevDate = new Date(curYear, curMonthIdx - 1, 1);
    const prevYear = prevDate.getFullYear();
    const prevMonthIdx = prevDate.getMonth();

    const clampCurDay = (desiredDay) => Math.max(1, Math.min(desiredDay, todayDay));

    if (txCountRows[0].cnt === 0) {
      const sampleTransactions = [
        // Previous month (11 transactions)
        { cat: 'income:Salary', type: 'income', amount: 115000.00, desc: 'Monthly Salary Credit', method: 'bank', date: formatDate(prevYear, prevMonthIdx, 1) },
        { cat: 'expense:Bills & Utilities', type: 'expense', amount: 18500.00, desc: 'Apartment Rent & Maintenance', method: 'bank', date: formatDate(prevYear, prevMonthIdx, 3) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 3420.00, desc: 'Weekly Supermarket Groceries', method: 'upi', date: formatDate(prevYear, prevMonthIdx, 5) },
        { cat: 'expense:Transport', type: 'expense', amount: 2150.00, desc: 'Metro Pass & Cab Rides', method: 'upi', date: formatDate(prevYear, prevMonthIdx, 8) },
        { cat: 'expense:Bills & Utilities', type: 'expense', amount: 2890.00, desc: 'Electricity & Fiber Internet', method: 'upi', date: formatDate(prevYear, prevMonthIdx, 11) },
        { cat: 'income:Freelance', type: 'income', amount: 22000.00, desc: 'API Integration Consulting', method: 'bank', date: formatDate(prevYear, prevMonthIdx, 14) },
        { cat: 'expense:Shopping', type: 'expense', amount: 6490.00, desc: 'Running Shoes & Sportswear', method: 'card', date: formatDate(prevYear, prevMonthIdx, 17) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 1980.00, desc: 'Weekend Dinner with Friends', method: 'card', date: formatDate(prevYear, prevMonthIdx, 20) },
        { cat: 'expense:Health', type: 'expense', amount: 1650.00, desc: 'Dental Checkup & Pharmacy', method: 'upi', date: formatDate(prevYear, prevMonthIdx, 23) },
        { cat: 'expense:Transport', type: 'expense', amount: 1450.00, desc: 'Fuel Refill', method: 'card', date: formatDate(prevYear, prevMonthIdx, 26) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 2450.00, desc: 'Fresh Produce & Coffee Beans', method: 'upi', date: formatDate(prevYear, prevMonthIdx, 28) },

        // Current month (15 transactions anchored up to today so Today/Yesterday groups populate)
        { cat: 'income:Salary', type: 'income', amount: 120000.00, desc: 'Monthly Salary Credit', method: 'bank', date: formatDate(curYear, curMonthIdx, clampCurDay(1)) },
        { cat: 'expense:Bills & Utilities', type: 'expense', amount: 18500.00, desc: 'Apartment Rent & Maintenance', method: 'bank', date: formatDate(curYear, curMonthIdx, clampCurDay(2)) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 3180.00, desc: 'Organic Groceries & Pantry', method: 'upi', date: formatDate(curYear, curMonthIdx, clampCurDay(3)) },
        { cat: 'expense:Transport', type: 'expense', amount: 1250.00, desc: 'Airport Cab & Tolls', method: 'upi', date: formatDate(curYear, curMonthIdx, clampCurDay(5)) },
        { cat: 'expense:Bills & Utilities', type: 'expense', amount: 3120.00, desc: 'Electricity, Water & Broadband', method: 'upi', date: formatDate(curYear, curMonthIdx, clampCurDay(6)) },
        { cat: 'expense:Shopping', type: 'expense', amount: 7850.00, desc: 'Mechanical Keyboard & Desk Mat', method: 'card', date: formatDate(curYear, curMonthIdx, clampCurDay(8)) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 1640.00, desc: 'Bistro Lunch & Espresso', method: 'upi', date: formatDate(curYear, curMonthIdx, clampCurDay(9)) },
        { cat: 'expense:Health', type: 'expense', amount: 2400.00, desc: 'Annual Health Panel Lab Test', method: 'card', date: formatDate(curYear, curMonthIdx, clampCurDay(10)) },
        { cat: 'income:Freelance', type: 'income', amount: 28500.00, desc: 'UI Architecture Review Retainer', method: 'bank', date: formatDate(curYear, curMonthIdx, clampCurDay(11)) },
        { cat: 'expense:Transport', type: 'expense', amount: 1890.00, desc: 'Fuel & Highway Fastag', method: 'card', date: formatDate(curYear, curMonthIdx, clampCurDay(12)) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 2890.00, desc: 'Family Dinner & Dessert', method: 'card', date: formatDate(curYear, curMonthIdx, clampCurDay(14)) },
        { cat: 'expense:Shopping', type: 'expense', amount: 3499.00, desc: 'Winter Jacket', method: 'card', date: formatDate(curYear, curMonthIdx, clampCurDay(15)) },
        { cat: 'expense:Health', type: 'expense', amount: 820.00, desc: 'Vitamins & First Aid Restock', method: 'cash', date: formatDate(curYear, curMonthIdx, clampCurDay(Math.max(1, todayDay - 2))) },
        { cat: 'expense:Food & Dining', type: 'expense', amount: 1120.00, desc: 'Artisanal Bakery & Tea', method: 'upi', date: formatDate(curYear, curMonthIdx, clampCurDay(Math.max(1, todayDay - 1))) },
        { cat: 'expense:Transport', type: 'expense', amount: 640.00, desc: 'Morning Metro & Ride Share', method: 'upi', date: formatDate(curYear, curMonthIdx, todayDay) },
      ];

      for (const tx of sampleTransactions) {
        const categoryId = catMap.get(tx.cat);
        if (!categoryId) continue;
        await conn.execute(
          `INSERT INTO transactions
             (user_id, category_id, type, amount, description, payment_method, transaction_date)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [userId, categoryId, tx.type, tx.amount, tx.desc, tx.method, tx.date]
        );
      }
    }

    // 5. Idempotently upsert 4 monthly expense category budgets
    const currentMonthStr = formatMonthYear(now);
    const sampleBudgets = [
      { cat: 'expense:Food & Dining', limit: 10000.00 },
      { cat: 'expense:Transport', limit: 4500.00 },
      { cat: 'expense:Bills & Utilities', limit: 21000.00 },
      { cat: 'expense:Shopping', limit: 15000.00 },
    ];

    for (const b of sampleBudgets) {
      const categoryId = catMap.get(b.cat);
      if (!categoryId) continue;
      await conn.execute(
        `INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE limit_amount = VALUES(limit_amount)`,
        [userId, categoryId, currentMonthStr, b.limit]
      );
    }

    await conn.commit();
    console.log(`SpendMind seed complete for ${demoEmail} (current month: ${currentMonthStr}).`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
