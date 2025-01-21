import type { CurrencyID } from '../../@types/currency';
import type { CurrencyResponse, Offer } from '../../@types/currency-json';

import Bun from 'bun';
import { db } from '../../db/connect';

import { sleep } from '../../utils/sleep';
import { currencyIDs, getCurrentDate, singleBar } from './utils';

async function getData<T>(a: string): Promise<T> {
  const response = await fetch('https://www.pathofexile.com/api/trade2/exchange/poe2/Standard', {
    // credentials: 'include',
    headers: {
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.5',
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-origin',
      'Priority': 'u=0',
      'Pragma': 'no-cache',
      'Cache-Control': 'no-cache',
    },
    referrer: 'https://www.pathofexile.com/trade2/exchange/poe2/Standard',
    body: `{\"query\":{\"status\":{\"option\":\"online\"},\"have\":[\"exalted\"],\"want\":[\"${a}\"]},\"sort\":{\"have\":\"asc\"},\"engine\":\"new\"}`,
    method: 'POST',
    mode: 'cors',
  });

  if (response.ok) {
    return response.json() as Promise<T>;
  }

  switch (response.status) {
    default: {
      throw new Error(`Error in get currency: ${a} ${response.status} ${response.statusText}`);
    }
  }
}

function getInterestedOffers(currentResponse: CurrencyResponse, wantCurrency: CurrencyID): Offer[] {
  const offerArray = [];
  const { result } = currentResponse;

  for (const id in result) {
    const offers = result[id].listing.offers;
    const interestedOffer = offers.filter((offer) => offer.exchange.currency === 'exalted' && offer.item.currency === wantCurrency);
    offerArray.push(...interestedOffer);
  }

  return offerArray;
}

async function writeToDb(offers: Offer[]) {
  const date = getCurrentDate();
  offers.forEach((offer, i) => {
    setTimeout(() => {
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
    }, 100 * i);
  });
}

async function getCurrency() {
  const progressBar = singleBar();
  progressBar.start(100, 0);
  for (const wantCurrency of currencyIDs) {
    const currencyApi = await getData<CurrencyResponse>(wantCurrency);
    const offers = getInterestedOffers(currencyApi, wantCurrency);
    await writeToDb(offers);

    const indexOfCurrency = currencyIDs.indexOf(wantCurrency);
    progressBar.update(100 / currencyIDs.length * (indexOfCurrency + 1));
    currencyIDs.indexOf(wantCurrency) !== currencyIDs.length - 1 && await sleep(15000);
  }
  progressBar.stop();
  console.log('all done');
  // await sleep (1000);
  // return Promise.reject(console.log('all done!'));
}

export async function main() {
  await getCurrency();

  // db.close();
}

// main().catch(console.error);
