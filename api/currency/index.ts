import type { CurrencyID } from '../../@types/currency';

import type { CurrencyResponse, Offer } from '../../@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import path, { normalize } from 'node:path';
import colors from 'ansi-colors';
import Bun from 'bun';
import { SingleBar } from 'cli-progress';
import { db } from '../../db/connect';

import { sleep } from '../../utils/sleep';
import { getCurrentDate } from './utils';

const downloadDir = './download/currency-history';

const currencyIDs: CurrencyID[] = [
  'transmute',
  'aug',
  'chance',
  'alch',
  'chaos',
  'vaal',
  'regal',
  // 'exalted',
  'divine',
  'annul',
  'artificers',
  'mirror',
  'scrap',
  'whetstone',
  'etcher',
  'bauble',
  'gcp',
];

async function getData<T>(a: string): Promise<T> {
  // const mockData = await Bun.file(normalize(`test1.json`)).json();
  // console.log('mockData', mockData);

  // return Promise.resolve(mockData as unknown as T);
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
  // console.log('currentResponse', currentResponse, 'wantCurrency', wantCurrency);
  const offerArray = [];
  const { result } = currentResponse;

  for (const id in result) {
    const offers = result[id].listing.offers;
    const interestedOffer = offers.filter((offer) => offer.exchange.currency === 'exalted' && offer.item.currency === wantCurrency);
    offerArray.push(...interestedOffer);
  }

  return offerArray;
}
// INSERT INTO exchange_data (date, currency, amount, whisper) VALUES ('2025-01-19', 'exalted', 1, '{0} Exalted Orb');

async function writeToDb(offers: Offer[]) {
  const date = getCurrentDate();
  offers.forEach((offer, i) => {
    setTimeout(() => {
      // console.log('offer', offer);
      const values = [date, offer.exchange.currency, offer.exchange.amount, offer.exchange.whisper];
      // console.log('values', values);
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
        console.log(`Error on insert into db on ${JSON.stringify(offer)}`, error);
      }
    }, 10 * i);
  });
}

async function getCurrency() {
  // 18
  const bar1 = new SingleBar({
    format: `Gathering Currency |${colors.cyan('{bar}')}| {percentage}% || {value}/{total} Chunks || Speed: {speed}`,
    barCompleteChar: '\u2588',
    barIncompleteChar: '\u2591',
    hideCursor: true,
  });
  bar1.start(100, 0);
  for (const wantCurrency of currencyIDs) {
    const currencyApi = await getData<CurrencyResponse>(wantCurrency);
    // await Bun.write('test1.json', JSON.stringify(currencyApi));
    const offers = getInterestedOffers(currencyApi, wantCurrency);
    // console.log('offers', offers.length);
    await writeToDb(offers);

    // await createFolderAndWriteData({
    //   [wantCurrency]: offers,
    // });

    const indexOfCurrency = currencyIDs.indexOf(wantCurrency);
    bar1.update(100 / currencyIDs.length * (indexOfCurrency + 1));
    currencyIDs.indexOf(wantCurrency) !== currencyIDs.length - 1 && await sleep(15000);
    // await sleep(15000);
  }
  bar1.stop();

  return Promise.reject(console.log('all done!'));
}

async function createFolderAndWriteData(currencyInformation: Record<string, Offer[]>) {
  const files = await readdir(downloadDir);

  const data = new Date();
  const day = data.getDate();
  const month = data.getMonth() + 1;
  const zeroOnMonth = month < 10 ? `0${month}` : month;
  const year = data.getFullYear();
  const folderName = `${day}.${zeroOnMonth}.${year}`;

  const isFolderExist = files.includes(folderName);

  if (!isFolderExist) {
    await mkdir(`${downloadDir}/${folderName}`, { recursive: true });
  }

  for (const currency in currencyInformation) {
    await Bun.write(`${downloadDir}/${folderName}/${currency}.json`, JSON.stringify(currencyInformation[currency]));
  }
}

async function main() {
  await getCurrency();

  db.close();
}

main().then().catch(console.error);
