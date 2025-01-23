import type { Goods, goods } from '~~api/currency/utils';
import type { DbOffer, Offer } from '../../@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';
import { SingleBar } from 'cli-progress';
import { getCurrentDate, singleBar } from '~~api/currency/utils';
import { db } from '~~db/connect';
import { sleep } from '~~utils/sleep';

// main().then().catch(console.error);

export async function main(good: Goods, date: string) {
  await filterAndWriteToDb(good, date);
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

async function writeToDb(filteredOffers: DbOffer[], currentDate: string, groupId: string) {
  for (const offer of filteredOffers) {
    const query = db.query(`
      INSERT INTO filtered_currency_offers (date, exchange_currency, exchange_amount, exchange_whisper, item_currency, item_amount, item_stock, item_id, item_whisper, group_id)
      VALUES ($date, $exchangeCurrency, $exchangeAmount, $exchangeWhisper, $itemCurrency, $itemAmount, $itemStock, $itemId, $itemWhisper, $groupId)`);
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
        $groupId: groupId,
      });
    } catch (error) {
      console.log(`Error on insert into filtered_currency_offers on ${JSON.stringify(offer)}`, error);
    }
    await sleep(100);
  }
}
async function filterAndWriteToDb(good: Goods, date: string) {
  const query = db.query(`SELECT * FROM currency_offers WHERE date = $currentDate AND group_id = $groupId`);
  const goodItems = good.items;
  const offersByCurrentDate = query.all({
    $currentDate: date,
    $groupId: good.group_id,
  }) as DbOffer[];

  const progressBar = singleBar(`Filtering`, 'cyan');
  progressBar.start(100, 0);

  for (const offerByCurrency of goodItems) {
    const offers = offersByCurrentDate.filter((offer) => offer.item_currency === offerByCurrency);
    const filteredOffers = getFilteredOffers(offers);
    await writeToDb(filteredOffers, date, good.group_id);

    const indexOfCurrency = goodItems.indexOf(offerByCurrency);
    progressBar.update(100 / goodItems.length * (indexOfCurrency + 1));
  }

  progressBar.stop();
}
