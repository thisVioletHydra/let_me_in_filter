import type { CurrencyID } from '../../@types/currency';
import colors from 'ansi-colors';
import { SingleBar } from 'cli-progress';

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

export function singleBar() {
  return new SingleBar({
    format: `Gathering Currency |${colors.cyan('{bar}')}| {percentage}% || {value}/{total} Chunks || Speed: {speed}`,
    barCompleteChar: '\u2588',
    barIncompleteChar: '\u2591',
    hideCursor: true,
  });
}
