import type { DbOffer, Offer } from '~~@types/currency-json';
import { readdir } from 'node:fs/promises';
import { getCurrentDate, goods } from '~~api/currency/utils';
import { db } from '~~db/connect';
import { sleep } from '~~utils/sleep';

async function writeToDb(date: string, offer: Offer) {
  const query = db.query(`
    INSERT INTO currency_offers (date, exchange_currency, exchange_amount, exchange_whisper, item_currency, item_amount, item_stock, item_id, item_whisper)
    VALUES ($date, $exchangeCurrency, $exchangeAmount, $exchangeWhisper, $itemCurrency, $itemAmount, $itemStock, $itemId, $itemWhisper)`);
  try {
    // db.run(`INSERT INTO exchange_data (date, currency, amount, whisper) VALUES ('? ? ? ?');`, date, offer.exchange.currency, offer.exchange.amount, offer.exchange.whisper);
    query.run({
      $date: date,
      $exchangeCurrency: offer.exchange.currency,
      $exchangeAmount: offer.exchange.amount,
      $exchangeWhisper: offer.exchange.whisper,
      $itemCurrency: offer.item.currency,
      $itemAmount: offer.item.amount,
      $itemStock: offer.item.stock,
      $itemId: offer.item.id,
      $itemWhisper: offer.item.whisper,
    });
  } catch (error) {
    console.log(`Error on insert into currency_offers on ${JSON.stringify(offer)}`, error);
  }
}

async function main() {
  const historyDates = await readdir(`./download/currency-history`);
  for (const historyDate of historyDates) {
    const currencies = await readdir(`./download/currency-history/${historyDate}`);

    for (const currency of currencies) {
      const offers: Offer[] = await Bun.file(`./download/currency-history/${historyDate}/${currency}`).json() as Offer[];

      for (const offer of offers) {
        // console.log(historyDate, offer.exchange.);
        console.log('offer', offer);
        await writeToDb(historyDate, offer);
        await sleep(10);
      }
    }
  }
}

// main().then().catch(console.error);

async function scripts() {
  const currentDate = getCurrentDate();

  // for (const good of goods) {
  const query = db.query(`
      SELECT * FROM currency_offers WHERE date = $currentDate AND item_currency = 'divine'
      `);

  const offers = query.all({
    $currentDate: '24.01.2025',
    // $good: good.group_id,
  }) as DbOffer[];

  console.log('offers', offers);
  // await sleep(4000);
  // }
  /*
  try {
    const query = db.query(`
    SELECT * FROM currency_offers WHERE date = '22.01.2025' AND group_id = 'currency'`);
    const data = query.all() as DbOffer[];
    console.log('data', data);
  } catch (error) {
    console.error('Error', error);
  } finally {
    db.close();
  }
   */
}

// async function scripts() {
//   try {
//     db.query(`
//       DELETE FROM currency_offers
//       WHERE date = '24.01.2025'
//       `).run();
//     // console.log('data', data);
//   } catch (error) {
//     console.error('Error', error);
//   } finally {
//     db.close();
//   }
// }

scripts().then().catch(console.error);
