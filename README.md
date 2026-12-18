# SpendMind — Mobile-First Expense Tracker

Production-ready, mobile-first personal finance and expense tracking web application built with **HTML5**, **CSS3 (Clean Teal `#0F766E` Light Mode)**, **Vanilla JS (ES Modules)**, **Chart.js** (served locally), **Express 5**, and **MySQL (`mysql2/promise`)**.

## Preview

### Landing Page
![SpendMind Landing Page](docs/images/landing.png)

### Mobile Dashboard & Date-Grouped Transactions
| Dashboard (`412px`) | Transactions History (`412px`) |
| :---: | :---: |
| ![SpendMind Mobile Dashboard](docs/images/dashboard.png) | ![SpendMind Transactions History](docs/images/transactions.png) |

## Project Structure

```text
spendmind/
├── package.json
├── .env.example
├── sql/schema.sql
├── docs/images/
├── src/
└── public/
```

## Architecture

- **Same-origin full-stack server:** Express 5 (`http://localhost:5000`) serves the landing page (`public/landing.html`), mobile-first app (`public/index.html`), local Chart.js (`/vendor/chart.js`), and the REST API (`/api/*`).
- **No `cors` middleware required:** Because frontend and API share the same origin, `cors` is omitted. *(If you deploy the frontend and API on separate origins later, install and configure `cors` with explicit `origin` and `credentials: true`.)*
- **Security:** JWT stored in an `httpOnly`, `sameSite: 'lax'` cookie (`spendmind_token`), `bcryptjs` async password hashing (12 rounds), Helmet 9 strict CSP (`script-src 'self'`, `style-src 'self'`), rate limiting on `/api` and `/api/auth`, Zod v4 request validation, and parameterized `mysql2` queries.
- **Exports:** Filtered Excel (`.xlsx`) downloads via `exceljs` with fitted column widths and UTC-safe `dd-mm-yyyy` dates, plus formula-hardened CSV (`?format=csv`).

## Prerequisites

- **Node.js** 20+ LTS (tested on Node v22)
- **MySQL** 8.4 LTS or 9.7 LTS

## Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` (`DB_NAME=spendmind`) and set your MySQL credentials and `JWT_SECRET`:

   ```bash
   cp .env.example .env
   ```

3. **Initialize the `spendmind` MySQL database and tables:**

   ```bash
   mysql -u root -p < sql/schema.sql
   # or via Node (no mysql CLI needed on PATH):
   npm run db:init
   ```

4. **Seed the demo account, sample transactions, and monthly budgets (idempotent):**

   ```bash
   npm run seed
   ```

   Demo credentials:
   - **Email:** `demo@spendmind.app`
   - **Password:** `Demo@12345`

5. **Start the application:**

   ```bash
   # Development (Node built-in --watch)
   npm run dev

   # Production
   npm start
   ```

   Open [http://localhost:5000](http://localhost:5000) in your browser.
