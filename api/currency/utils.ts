import type { CurrencyID } from '../../@types/currency';
import colors from 'ansi-colors';
import { SingleBar } from 'cli-progress';

export function getCurrentDate() {
  const currentDate = new Date();
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  const formattedData = currentDate.toLocaleDateString('en-GB', options).replace(/\//g, '.');

  return formattedData;
}

const soulcores = [
  'soul-core-of-tacati',
  'soul-core-of-opiloti',
  'soul-core-of-jiquani',
  'soul-core-of-zalatl',
  'soul-core-of-citaqualotl',
  'soul-core-of-puhuarte',
  'soul-core-of-tzamoto',
  'soul-core-of-xopec',
  'soul-core-of-azcapa',
  'soul-core-of-topotante',
  'soul-core-of-quipolatl',
  'soul-core-of-ticaba',
  'soul-core-of-atmohua',
  'soul-core-of-cholotl',
  'soul-core-of-zantipi',
] as const;

export const currencyIDs: CurrencyID[] = [
  'transmute',
  'aug',
  'chance',
  'alch',
  'chaos',
  'vaal',
  'regal',
  'divine',
  'annul',
  'artificers',
  'mirror',
  'scrap',
  'whetstone',
  'etcher',
  'bauble',
  'gcp',
  ...soulcores,
];

export function singleBar() {
  return new SingleBar({
    format: `Gathering Currency |${colors.cyan('{bar}')}| {percentage}% || {value}/{total} Chunks || Speed: {speed}`,
    barCompleteChar: '\u2588',
    barIncompleteChar: '\u2591',
    hideCursor: true,
  });
}
