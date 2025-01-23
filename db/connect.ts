import { Database } from 'bun:sqlite';

const db = new Database('db/exile.sqlite', { create: true });
// const db = new Database('db/test.sqlite', { create: true });

// db.run('DROP TABLE IF EXISTS currency_offers');
// db.run('CREATE TABLE IF !EXISTS currency_offers')
// Currency

try {
  db.run(`CREATE TABLE IF NOT EXISTS currency_offers (
    _id INTEGER PRIMARY KEY,
    date TEXT,
    exchange_currency TEXT,
    exchange_amount INTEGER,
    item_currency TEXT,
    item_amount INTEGER,
    item_stock INTEGER,
    item_id TEXT,
    group_id TEXT
  )
    `);

  db.run(`CREATE TABLE IF NOT EXISTS filtered_currency_offers (
    _id INTEGER PRIMARY KEY,
    date TEXT,
    exchange_currency TEXT,
    exchange_amount INTEGER,
    item_currency TEXT,
    item_amount INTEGER,
    item_stock INTEGER,
    item_id TEXT,
    group_id TEXT
  )
    `);

  db.run(`CREATE TABLE IF NOT EXISTS exchange_currency (
    _id INTEGER PRIMARY KEY,
    date TEXT,
    currency TEXT,
    quotes INTEGER,
    group_id TEXT
  )
    `);
} catch (error) {
  console.error(error);
}

export { db };
