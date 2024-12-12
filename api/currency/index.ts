import type { CurrencyID } from '@types/currency';

import type { CurrencyResponse } from './types';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { sleep } from '../../utils/sleep';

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
  'exalted',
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
      throw new Error('Error in get currency');
    }
  }
}

async function getCurrency() {
  for (const a of ['wisdom', 'aug'] as CurrencyID[]) {
    const getCurrency = await getData<CurrencyResponse>(a);

    console.log('get', getCurrency);
    console.log('*'.repeat(100));
    await sleep(5000);
  }
}

async function createFolder() {
  const downloadDir = './download/currency-history';
  const files = await readdir(downloadDir);

  const data = new Date();
  const folderName = data.toLocaleDateString('en-US').replaceAll('/', '.');

  const isFolderExist = files.includes(folderName);

  if (!isFolderExist) {
    await mkdir(`${downloadDir}/${folderName}`, { recursive: true });
  }
}

// createFolder().then().catch(console.error);
// getCurrency().then().catch(console.error);

main().then().catch(console.error);

async function main() {
  // request
  const currencyInformation = await getCurrency();
  // analyze. get offers
  // create folder
  // write data
}
