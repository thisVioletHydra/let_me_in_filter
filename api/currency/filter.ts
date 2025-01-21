import type { DbOffer, Offer } from '../../@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';
import { SingleBar } from 'cli-progress';
import { db } from 'db/connect';
import { sleep } from 'utils/sleep';
import { currencyIDs, getCurrentDate, singleBar } from './utils';

const downloadDir = './download/currency-history';
const filterDir = './download/currency-history-filtered';

// main().then().catch(console.error);

export async function main() {
  await filterCurrencyAndWriteToDb();
}

function getExaltedCostArray(offers: DbOffer[]): number[] {
  return offers.map((offer) => offer.exchange_amount / offer.item_amount);
}

function getFilteredOffers(offers: DbOffer[]): DbOffer[] {
  const sortedExaltedCostArray = getExaltedCostArray(offers).sort((a, b) => a - b);
  let median;
  const mid = Math.floor(sortedExaltedCostArray.length / 2);
  if (sortedExaltedCostArray.length % 2 === 0) {
    median = (sortedExaltedCostArray[mid - 1] + sortedExaltedCostArray[mid]) / 2;
  } else {
    median = sortedExaltedCostArray[mid];
  }

  const exaltedCoefficient = median * 0.333;

  return offers.filter((offer) => {
    const exaltedCost = offer.exchange_amount / offer.item_amount;

    return exaltedCost <= median + exaltedCoefficient && exaltedCost >= median - exaltedCoefficient;
  });
}

async function writeFilteredOffers(filteredOffers: Offer[], currencyHistoryFolderFile: string, currencyHistoryFolder: string) {
  const files = await readdir(filterDir);

  const isFolderExist = files.includes(currencyHistoryFolder);

  if (!isFolderExist) {
    await mkdir(`${filterDir}/${currencyHistoryFolder}`);
  }

  await Bun.write(`${filterDir}/${currencyHistoryFolder}/${currencyHistoryFolderFile}`, JSON.stringify(filteredOffers));
}
async function writeToDb(filteredOffers: DbOffer[], currentDate: string) {
  for (const offer of filteredOffers) {
    const query = db.query(`
      INSERT INTO filtered_currency_offers (date, exchange_currency, exchange_amount, exchange_whisper, item_currency, item_amount, item_stock, item_id, item_whisper)
      VALUES ($date, $exchangeCurrency, $exchangeAmount, $exchangeWhisper, $itemCurrency, $itemAmount, $itemStock, $itemId, $itemWhisper)`);
    try {
      query.run({
        $date: currentDate,
        $exchangeCurrency: offer.exchange_currency,
        $exchangeAmount: offer.exchange_amount,
        $exchangeWhisper: offer.exchange_amount,
        $itemCurrency: offer.item_currency,
        $itemAmount: offer.item_amount,
        $itemStock: offer.item_stock,
        $itemId: offer.item_id,
        $itemWhisper: offer.item_whisper,
      });
    } catch (error) {
      console.log(`Error on insert into filtered_currency_offers on ${JSON.stringify(offer)}`, error);
    }
    await sleep(100);
  }
}
async function filterCurrencyAndWriteToDb() {
  const currentDate = getCurrentDate();
  const query = db.query(`SELECT * FROM currency_offers WHERE date = $currentDate`);
  // const offers = query.all();
  const offersByCurrentDate = query.all({
    $currentDate: currentDate,
  }) as DbOffer[];

  const progressBar = singleBar();
  progressBar.start(100, 0);

  for (const offerByCurrency of currencyIDs) {
    console.log('offerByCurrency', offerByCurrency);
    const offers = offersByCurrentDate.filter((offer) => offer.item_currency === offerByCurrency);
    const filteredOffers = getFilteredOffers(offers);
    await writeToDb(filteredOffers, currentDate);
    const indexOfCurrency = currencyIDs.indexOf(offerByCurrency);
    progressBar.update(100 / currencyIDs.length * (indexOfCurrency + 1));
  }

  progressBar.stop();
}
