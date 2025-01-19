import { Database } from 'bun:sqlite';

const db = new Database('db/exile.sqlite', { create: true });

// db.run('DROP TABLE IF EXISTS currency_offers');

const offerTableExist = db.prepare<{ count: number }, string>('SELECT count(*) as count FROM sqlite_master WHERE type=\'table\' AND name=\'currency_offers\'').get();
console.log('offerTableExist', offerTableExist);
if (offerTableExist?.count === 0) {
  db.run(`CREATE TABLE currency_offers (
    _id INTEGER PRIMARY KEY,
    date TEXT,
    exchange_currency TEXT,
    exchange_amount INTEGER,
    exchange_whisper TEXT,
    item_currency TEXT,
    item_amount INTEGER,
    item_stock INTEGER,
    item_id TEXT,
    item_whisper TEXT
  )
    `);
}
export { db };
