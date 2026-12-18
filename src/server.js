import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

import pool from './config/db.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import transactionRoutes from './routes/transactions.js';
import budgetRoutes from './routes/budgets.js';
import summaryRoutes from './routes/summary.js';
import { errorHandler } from './middleware/errorHandler.js';
import { hasValidSessionCookie } from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const chartJsPath = path.join(rootDir, 'node_modules', 'chart.js', 'dist', 'chart.umd.min.js');

const app = express();

// Trust first proxy when deployed behind a reverse proxy in production
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers & tight CSP (no inline scripts/styles, no external CDNs)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      service: 'spendmind',
      status: 'ok',
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      service: 'spendmind',
      status: 'error',
      db: 'disconnected',
      error: process.env.NODE_ENV === 'production' ? 'Database unavailable' : err.message,
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/summary', summaryRoutes);

// 404 handler for unknown API routes (must precede SPA fallback)
app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'Route not found' });
});

// Local Chart.js UMD bundle
app.get('/vendor/chart.js', (req, res) => {
  return res.sendFile(chartJsPath);
});

// Landing page vs authenticated Dashboard at '/'
app.get('/', (req, res) => {
  const targetFile = hasValidSessionCookie(req) ? 'index.html' : 'landing.html';
  return res.sendFile(path.join(publicDir, targetFile));
});

// Always preview landing page at '/welcome'
app.get('/welcome', (req, res) => {
  return res.sendFile(path.join(publicDir, 'landing.html'));
});

// Static assets (disable auto-index so '/' goes through the auth-aware handler above)
app.use(express.static(publicDir, { index: false }));

// SPA fallback for client-side History API routes
app.use((req, res, next) => {
  if (
    req.method === 'GET' &&
    !req.path.startsWith('/api') &&
    !req.path.startsWith('/vendor/') &&
    !path.extname(req.path)
  ) {
    return res.sendFile(path.join(publicDir, 'index.html'));
  }
  return next();
});

// Central Express 5 error handler
app.use(errorHandler);

const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
  console.log(`SpendMind running on http://localhost:${port}`);
});
