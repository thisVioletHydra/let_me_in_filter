import type { DbOffer, Offer } from '~~@types/currency-json';
import type { Goods } from '~~api/currency/utils';
import { getCurrentDate, singleBar } from '~~api/currency/utils';

import { db } from '~~db/connect';
import { sleep } from '~~utils/sleep';

// main().then().catch(console.error);

export async function main(good: Goods, date: string) {
  await calculateExchange(good, date);
}

function calculateCurrencyQuotes(offers: DbOffer[]): string {
  const allOffersStockCount = offers.reduce((acc, offer) => acc + offer.item_stock, 0);

  const offersEffective = offers.map((offer) => {
    const priceCoefficient = offer.exchange_amount / offer.item_amount;
    const stockCoefficient = Math.floor((offer.item_stock / allOffersStockCount) * 100);

    return {
      priceCoefficient,
      stockCoefficient,
      stock: offer.item_stock,
    };
  });

  const findBest = offersEffective.find((offer) => offer.stockCoefficient >= 51);

  if (findBest) {
    return findBest.priceCoefficient.toFixed(3);
  } else {
    const percentForOffer = (100 / allOffersStockCount) - (100 / allOffersStockCount) * 0.333;
    const filteredOffers = offersEffective.filter((offer) => offer.stockCoefficient >= percentForOffer);
    const filteredOffersStockCount = filteredOffers.reduce((acc, offer) => acc + offer.stock, 0);
    const recalculateStock = filteredOffers.map((offer) => {
      return {
        ...offer,
        stockCoefficient: Math.floor((offer.stock / filteredOffersStockCount) * 100),
      };
    });
    const middleRecalculateStock = recalculateStock.reduce((acc, offer) => acc + offer.priceCoefficient, 0) / recalculateStock.length;

    return middleRecalculateStock.toFixed(3);
  }
}

async function writeToDb(date: string, currency: string, quotes: string, groupId: string) {
  const query = db.query(`
    INSERT INTO exchange_currency (date, currency, quotes, group_id)
    VALUES ($date, $currency, $quotes, $groupId)`);
  try {
    query.run({
      $date: date,
      $currency: currency,
      $quotes: quotes,
      $groupId: groupId,
    });
  } catch (error) {
    console.log(`Error on insert into exchange_currency on ${JSON.stringify({ date, currency, quotes })}`, error);
  }
  await sleep(100);
}
async function calculateExchange(good: Goods, date: string) {
  const query = db.query(`SELECT * FROM filtered_currency_offers WHERE date = $currentDate AND group_id = $groupId`);
  const filteredOffersByCurrentDate = query.all({
    $currentDate: date,
    $groupId: good.group_id,
  }) as DbOffer[];

  const itemGoods = good.items;

  for (const item of itemGoods) {
    const offers = filteredOffersByCurrentDate.filter((offer) => offer.item_currency === item);
    const resultCurrencyQuotes = offers.length && calculateCurrencyQuotes(offers);
    const quotes = resultCurrencyQuotes === 0 ? '' : resultCurrencyQuotes;

    await writeToDb(date, item, quotes, good.group_id);
  }
  console.log('Exchange currency calculated');
}
