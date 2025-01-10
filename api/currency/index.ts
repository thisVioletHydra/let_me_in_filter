import type { CurrencyID } from '@types/currency';

import type { CurrencyResponse, Offer } from '@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import colors from 'ansi-colors';
import Bun from 'bun';
import { SingleBar } from 'cli-progress';

import { sleep } from '../../utils/sleep';

const downloadDir = './download/currency-history';

const currencyIDs: CurrencyID[] = [
  'transmutation-shard',
  'regal-shard',
  'artificers-shard',
  'wisdom',
  'transmute',
  'aug',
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
˜
  for (const id in result) {
    const offers = result[id].listing.offers;
    const interestedOffer = offers.filter((offer) => offer.exchange.currency === 'exalted' && offer.item.currency === wantCurrency);
    offerArray.push(...interestedOffer);
  }

  return offerArray;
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
    const getCurrency = await getData<CurrencyResponse>(wantCurrency);

    const offers = getInterestedOffers(getCurrency, wantCurrency);

    await createFolderAndWriteData({
      [wantCurrency]: offers,
    });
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
}

main().then().catch(console.error);
