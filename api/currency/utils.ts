import type { CurrencyID } from '@types/currency';

export function getCurrentDate() {
  const currentDate = new Date();
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  const formattedData = currentDate.toLocaleDateString('en-GB', options).replace(/\//g, '.');

  return formattedData;
}

export const currencyIDs: CurrencyID[] = [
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
