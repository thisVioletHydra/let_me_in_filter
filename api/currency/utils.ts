import type { CurrencyID } from '../../@types/currency';
import colors from 'ansi-colors';
import { SingleBar } from 'cli-progress';

type Day = `${0 | 1 | 2 | 3}${number}`; // 01-31
type Month = `${0 | 1}${number}`; // 01-12
type Year = `${number}${number}${number}${number}`; // 0000-9999

export type CloclDateString = `${Day}.${Month}.${Year}`;

export function getCurrentDate() {
  const currentDate = new Date();
  const options = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  } satisfies Intl.DateTimeFormatOptions;

  const formattedData: CloclDateString = currentDate
    .toLocaleDateString('en-GB', options)
    .replace(/\//g, '.') as CloclDateString;

  console.log(`[LOG] formattedData`, `<${typeof formattedData}>`, formattedData);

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

export function singleBar(formatText: string, color: 'cyan' | 'blue') {
  const barColor = color === 'cyan'
    ? colors.cyan('{bar}')
    : colors.blue('{bar}');

  return new SingleBar({
    format: `${formatText} |${barColor}| {percentage}% || {value}/{total} Chunks || Speed: {speed}`,
    barCompleteChar: '\u2588',
    barIncompleteChar: '\u2591',
    hideCursor: true,
  });
}

export const tableNames: { title: string, offerTable: string, exchangeTable: string }[] = [
  {
    title: 'Currency',
    offerTable: 'currency_offers',
    exchangeTable: 'exchange_currency',
  },
  {
    title: 'Fragments',
    offerTable: 'fragments_offers',
    exchangeTable: 'exchange_fragments',
  },
  {
    title: 'Runes',
    offerTable: 'runes_offers',
    exchangeTable: 'exchange_runes',
  },
  {
    title: 'Essences',
    offerTable: 'essences_offers',
    exchangeTable: 'exchange_essences',
  },
  {
    title: 'Soul Cores',
    offerTable: 'soul_cores_offers',
    exchangeTable: 'exchange_soul_cores',
  },
  {
    title: 'Breach Catalysts',
    offerTable: 'breach_catalysts_offers',
    exchangeTable: 'exchange_breach_catalysts',
  },
  {
    title: 'Expedition Coinage & Artifacts',
    offerTable: 'expedition_offers',
    exchangeTable: 'exchange_expedition',
  },
  {
    title: 'Ritual Omens',
    offerTable: 'ritual_omens_offers',
    exchangeTable: 'exchange_ritual_omens',
  },
  {
    title: 'Delirium Distillations',
    offerTable: 'delirium_distillations_offers',
    exchangeTable: 'exchange_delirium_distillations',
  },
  {
    title: 'Waystones & Tablets',
    offerTable: 'waystones_offers',
    exchangeTable: 'exchange_waystones',
  },
];

export type Goods = typeof goods[number];
export const goods = [
  {
    title: 'Currency',
    group_id: 'currency',
    items: [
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
    ],
  },
  {
    title: 'Fragments',
    group_id: 'fragments',
    items: [
      'breach-splinter',
      'breachstone',
      'simulacrum-splinter',
      'simulacrum',
      'an-audience-with-the-king',
      'cowardly-fate',
      'deadly-fate',
      'victorious-fate',
      'ancient-crisis-fragment',
      'faded-crisis-fragment',
      'weathered-crisis-fragment',
    ],
  },
  {
    title: 'Runes',
    group_id: 'runes',
    items: [
      'desert-rune',
      'glacial-rune',
      'storm-rune',
      'iron-rune',
      'body-rune',
      'mind-rune',
      'rebirth-rune',
      'inspiration-rune',
      'stone-rune',
      'vision-rune',
    ],
  },
  {
    title: 'Essences',
    group_id: 'essences',
    items: [
      'essence-of-the-body',
      'essence-of-the-mind',
      'essence-of-enhancement',
      'essence-of-torment',
      'essence-of-flames',
      'essence-of-ice',
      'essence-of-electricity',
      'essence-of-ruin',
      'essence-of-battle',
      'essence-of-sorcery',
      'essence-of-haste',
      'essence-of-the-infinite',
      'greater-essence-of-the-body',
      'greater-essence-of-the-mind',
      'greater-essence-of-enhancement',
      'greater-essence-of-torment',
      'greater-essence-of-flames',
      'greater-essence-of-ice',
      'greater-essence-of-electricity',
      'greater-essence-of-ruin',
      'greater-essence-of-battle',
      'greater-essence-of-sorcery',
      'greater-essence-of-haste',
      'greater-essence-of-the-infinite',
    ],
  },
  {
    title: 'Soul Cores',
    group_id: 'soul_cores',
    items: [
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
    ],
  },
  {
    title: 'Breach Catalysts',
    group_id: 'breach_catalysts',
    items: [
      'flesh-catalyst',
      'neural-catalyst',
      'carapace-catalyst',
      'uul-netols-catalyst',
      'xophs-catalyst',
      'tuls-catalyst',
      'eshs-catalyst',
      'chayulas-catalyst',
      'reaver-catalyst',
      'sibilant-catalyst',
      'skittering-catalyst',
      'adaptive-catalyst',
    ],
  },
  {
    title: 'Expedition Coinage & Artifacts',
    group_id: 'expedition',
    items: [
      'exotic-coinage',
      'broken-circle-artifact',
      'black-scythe-artifact',
      'order-artifact',
      'sun-artifact',
    ],
  },
  {
    title: 'Ritual Omens',
    group_id: 'ritual_omens',
    items: [
      'omen-of-refreshment',
      'omen-of-resurgence',
      'omen-of-amelioration',
      'omen-of-whittling',
      'omen-of-sinistral-erasure',
      'omen-of-dextral-erasure',
      'omen-of-sinistral-alchemy',
      'omen-of-dextral-alchemy',
      'omen-of-sinistral-coronation',
      'omen-of-dextral-coronation',
      'omen-of-corruption',
      'omen-of-greater-exaltation',
      'omen-of-sinistral-exaltation',
      'omen-of-dextral-exaltation',
      'omen-of-greater-annulment',
      'omen-of-sinistral-annulment',
      'omen-of-dextral-annulment',
    ],
  },
  {
    title: 'Delirium Distillations',
    group_id: 'delirium_distillations',
    items: [
      'distilled-ire',
      'distilled-guilt',
      'distilled-greed',
      'distilled-paranoia',
      'distilled-envy',
      'distilled-disgust',
      'distilled-despair',
      'distilled-fear',
      'distilled-suffering',
      'distilled-isolation',
    ],
  },
  {
    title: 'Waystones & Tablets',
    group_id: 'waystones',
    items: [
      'waystone-1',
      'waystone-2',
      'waystone-3',
      'waystone-4',
      'waystone-5',
      'waystone-6',
      'waystone-7',
      'waystone-8',
      'waystone-9',
      'waystone-10',
      'waystone-11',
      'waystone-12',
      'waystone-13',
      'waystone-14',
      'waystone-15',
      'waystone-16',
      'precursor-tablet',
      'breach-precursor-tablet',
      'expedition-precursor-tablet',
      'delirium-precursor-tablet',
      'ritual-precursor-tablet',
      'overseer-precursor-tablet',
    ],
  },
] as const;
