-- SpendMind Database Schema (MySQL 8.4 LTS / 9.7 LTS compatible)

CREATE DATABASE IF NOT EXISTS spendmind
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE spendmind;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  name VARCHAR(60) NOT NULL,
  type ENUM('expense', 'income') NOT NULL,
  color VARCHAR(7) NOT NULL,
  icon VARCHAR(40) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_categories_user_type (user_id, type),
  CONSTRAINT fk_categories_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  type ENUM('expense', 'income') NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  payment_method ENUM('upi', 'card', 'cash', 'bank') NOT NULL DEFAULT 'upi',
  transaction_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_transactions_amount CHECK (amount > 0),
  INDEX idx_transactions_user_date (user_id, transaction_date DESC),
  INDEX idx_transactions_user_category (user_id, category_id),
  CONSTRAINT fk_transactions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_transactions_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS budgets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  month_year CHAR(7) NOT NULL,
  limit_amount DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_budgets_limit CHECK (limit_amount > 0),
  UNIQUE KEY uq_budgets_user_category_month (user_id, category_id, month_year),
  CONSTRAINT fk_budgets_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_budgets_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Idempotent Global Default Categories (user_id IS NULL)
INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Food & Dining', 'expense', '#F43F5E', 'utensils'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Food & Dining' AND type = 'expense'
);

INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Transport', 'expense', '#38BDF8', 'car'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Transport' AND type = 'expense'
);

INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Bills & Utilities', 'expense', '#F59E0B', 'zap'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Bills & Utilities' AND type = 'expense'
);

INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Shopping', 'expense', '#A855F7', 'bag'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Shopping' AND type = 'expense'
);

INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Health', 'expense', '#10B981', 'heart'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Health' AND type = 'expense'
);

INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Salary', 'income', '#10B981', 'briefcase'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Salary' AND type = 'income'
);

INSERT INTO categories (user_id, name, type, color, icon)
SELECT NULL, 'Freelance', 'income', '#38BDF8', 'laptop'
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE user_id IS NULL AND name = 'Freelance' AND type = 'income'
);
