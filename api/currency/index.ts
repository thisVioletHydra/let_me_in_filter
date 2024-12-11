import type { CurrencyID } from '@types/currency';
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

// TODO: save data to download.txt
async function getCurrency() {
  for (const a of ['wisdom', 'aug'] as CurrencyID[]) {
    const result = await fetch('https://www.pathofexile.com/api/trade2/exchange/poe2/Standard', {
      credentials: 'include',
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
    console.log(await result.json());
    console.log('*'.repeat(100));
    await sleep(5000);
  }
}

getCurrency().then().catch(console.error);
