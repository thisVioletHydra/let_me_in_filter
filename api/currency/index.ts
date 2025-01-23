import type { CurrencyID } from '~~@types/currency';
import type { CurrencyResponse, Offer } from '~~@types/currency-json';

import type { goods } from '~~api/currency/utils';
import Bun from 'bun';
import { currencyIDs, getCurrentDate, singleBar } from '~~api/currency/utils';

import { db } from '~~db/connect';
import { sleep } from '~~utils/sleep';

// 🚀 💩 ☘️ 🏎 🚨 🐳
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
    body: `{\"query\":{\"status\":{\"option\":\"online\"},\"have\":[\"exalted\"],\"want\":[\"${a}\"]},\"sort\":{\"have\":\"exalted\"},\"engine\":\"new\"}`,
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
  for (const offer of offers) {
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

    await sleep(100);
  }
}

async function getCurrency(good: typeof goods[number]) {
  const progressBar = singleBar(`🏎 🏎 Screening currency::${good.title} 🏎 🏎`, 'cyan');
  progressBar.start(100, 0);
  for (const wantCurrency of good.items) {
    const currencyApi = await getData<CurrencyResponse>(wantCurrency);
    // const offers = getInterestedOffers(currencyApi, wantCurrency);
    // await writeToDb(offers);
    console.log('currencyApi', currencyApi);

    const indexOfCurrency = currencyIDs.indexOf(wantCurrency);
    progressBar.update(100 / currencyIDs.length * (indexOfCurrency + 1));
    currencyIDs.indexOf(wantCurrency) !== currencyIDs.length - 1 && await sleep(15000);
  }
  progressBar.stop();
  console.log('👏 👏 Screening completed 👏 👏');
  // await sleep (10000);
  // return Promise.reject(console.log('all done!'));
}

export async function main(good: typeof goods[number]) {
  await getCurrency(good);

  // db.close();
}

// main().catch(console.error);
