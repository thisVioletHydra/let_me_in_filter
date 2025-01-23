import { Database } from 'bun:sqlite';

// const db = new Database('db/exile.sqlite', { create: true });
const db = new Database('db/test.sqlite', { create: true });

// db.run('DROP TABLE IF EXISTS currency_offers');

// Currency
const offerTableExist = db.prepare<{ count: number }, string>('SELECT count(*) as count FROM sqlite_master WHERE type=\'table\' AND name=\'currency_offers\'').get();

if (offerTableExist?.count === 0) {
  db.run(`CREATE TABLE currency_offers (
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
}

const filteredOfferTableExist = db.prepare<{ count: number }, string>('SELECT count(*) as count FROM sqlite_master WHERE type=\'table\' AND name=\'filtered_currency_offers\'').get();

if (filteredOfferTableExist?.count === 0) {
  db.run(`CREATE TABLE filtered_currency_offers (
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
}

const exchangeCurrencyTableExist = db.prepare<{ count: number }, string>('SELECT count(*) as count FROM sqlite_master WHERE type=\'table\' AND name=\'exchange_currency\'').get();

if (exchangeCurrencyTableExist?.count === 0) {
  db.run(`CREATE TABLE exchange_currency (
    _id INTEGER PRIMARY KEY,
    date TEXT,
    currency TEXT,
    quotes INTEGER,
    group_id TEXT
  )
    `);
}

export { db };
