import type { CurrencyID } from '~~@types/currency';
import type { BaseType, TierList } from '~~@types/itemfilter';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { type CloclDateString, getCurrentDate } from '~~api/currency/utils';
import { db } from '~~db/connect';
import { tierList } from './tierList';
import { translateMe } from './translateMe';

const EX = 1;
const BALANCER = 0.01;
const DIV = 122.945 + BALANCER;

type PriceMap = Map<BaseType, `${number}/${number}`>;
type GreedCoefficientMap = Map<BaseType, number>;
type MarketQuantityMap = Map<BaseType, number>;

const price: PriceMap = new Map<BaseType, `${number}/${number}`>([
  // CurrencyMirror
  ['Mirror of Kalandra', `1/${DIV + 1 * 283123}`],
  ['Lesser Jeweller\'s Orb', '44/1'],
  ['Greater Jeweller\'s Orb', '1/20'],
  ['Perfect Jeweller\'s Orb', '1/425'],
  ['Exalted Orb', '1/1'],
  ['Omen of Sinistral Erasure', `1/${DIV * 18}`],
  ['Artificer\'s Shard', '8/1'],
  ['Transmutation Shard', '123/1'],
  ['Regal Shard', '123/1'],
  ['Chance Shard', '3/2'],
  ['Omen of Dextral Annulment', `1/${DIV * 14}`],
  ['Omen of Dextral Erasure', `1/${DIV * 11}`],
  ['Omen of Sinistral Annulment', `1/${DIV * 12}`],
  // ['__________', '123123123/1'],
]);

const greedCoefficient: GreedCoefficientMap = new Map([
  // ['Lesser Jeweller\'s Orb', 1],
  // ['Vaal Orb', 1],
  ['Mirror of Kalandra', 999],
  ['Orb of Alchemy', 2],
  ['Exalted Orb', 2],
  ['Chaos Orb', 1],
  // ['Orb of Transmutation', -1],
  // ['Orb of Augmentation', -1],
  // ['Breach Splinter', 1],
  // ['Orb of Transmutation', -1],
  // Добавьте другие предметы и их коэффициенты жадности по мере необходимости
]);

const marketQuantity: MarketQuantityMap = new Map([
  ['Lesser Jeweller\'s Orb', 100],
  ['Orb of Transmutation', 50],
  // Добавьте другие предметы и их количество на рынке по мере необходимости
]);

const tierOrder: TierList[] = tierList;

function calculateTier(ratio: number): TierList {
  /* eslint-disable-next-line ts/switch-exhaustiveness-check */
  switch (true) {
    case ratio >= DIV : return 'SS';
    case ratio >= DIV * 0.2: return 'S';
    case ratio >= DIV * 0.15: return 'A';
    case ratio >= DIV * 0.10: return 'B';
    case ratio >= DIV * 0.0500: return 'C';
    case ratio >= DIV * 0.0090: return 'D';
    case ratio >= DIV * 0.0050: return 'E';
    default: return 'F';
  }
}

function adjustTier(tier: TierList, greed: number): TierList {
  const currentIndex = tierOrder.indexOf(tier);
  const newIndex = Math.max(0, Math.min(tierOrder.length - 1, currentIndex - greed));

  return tierOrder[newIndex];
}

function parsePrice(priceStr: string): number {
  const [numerator, denominator] = priceStr.split('/').map(Number);

  return denominator / numerator;
}

const tierMap: Map<BaseType, TierList> = new Map();

function fallbackDay(clock: CloclDateString) {
  // Преобразуем строку в объект Date
  const date = new Date(clock.split('.').reverse().join('-'));

  // Откатываем дату на один день назад
  date.setDate(date.getDate() - 1);

  // Преобразуем объект Date обратно в строку в формате "dd.mm.yyyy"
  const formattedDate = `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}` as CloclDateString;

  console.log('Новая дата:', formattedDate);

  return formattedDate;
}

async function marketSync() {
  type qsliteBD = {
    date: string
    currency: CurrencyID
    quotes: string
  };

  const MAX_ATTEMPTS = 10;
  let currentDate = getCurrentDate();
  let list: qsliteBD[] = [];

  for (const _ of Array.from({ length: MAX_ATTEMPTS })) {
    const dbquery = db.query(`SELECT * FROM exchange_currency WHERE date = $currentDate`);
    list = dbquery.all({ $currentDate: currentDate }) as qsliteBD[];

    if (list.length > 0) {
      break; // Если данные найдены, выходим из цикла
    }

    // console.log(`[LOG] Attempt: No data found for date ${currentDate}`);
    currentDate = fallbackDay(currentDate); // Переходим к предыдущей дате
  }

  if (list.length === 0) {
    throw new Error(`Exceeded maximum attempts (${MAX_ATTEMPTS}) to fetch data from the database`);
  }

  // console.log(`[LOG] list`, `<${typeof list}>`, list);

  const DIV = Number(list.find((f) => f.currency === 'divine')?.quotes) + BALANCER;
  if (typeof DIV !== 'number' || Number.isNaN(DIV)) {
    throw new TypeError('DIV is not a number');
  }
  console.log(`[LOG] DIV`, `<${typeof DIV}>`, DIV);

  const result = list
    .map((f) => {
      const currency = translateMe(f.currency);
      if (currency === undefined)
        return false;

      return {
        currency,
        quotes: f.quotes,
      };
    })
    .filter(Boolean) as { currency: string, quotes: string }[];

  return result
    .filter((f) => f.currency !== '__unknown__')
    .filter((f) => typeof f.quotes === 'number');
}

async function getPrice(): Promise<Map<BaseType, TierList>> {
  const getMarket = await fs.readFile(path.join(process.cwd(), 'itemFilter', 'manifestPrice.json'), { encoding: 'utf-8' });
  const listMarket = JSON.parse(getMarket) as {
    class: string
    rarity: string
    baseType: string
    quotes: number
  }[];

  listMarket.forEach((f) => {
    const currentName = f.baseType as BaseType;
    const hasCurrency = price.has(currentName);

    if (hasCurrency === true) {
      /**
       * нашел значение в fallback
       */

      // console.log(`[LOG] currentName`, `<${typeof currentName}>`, currentName);
      const currentPrice = price.get(currentName);
      const readPrice = parsePrice(String(currentPrice));
      const greed = greedCoefficient.get(currentName) ?? 0;

      let tier = calculateTier(Number(readPrice));
      // console.log(`[LOG] tier`, `<${typeof tier}>`, tier);
      tier = adjustTier(tier, greed);
      tierMap.set(currentName, tier);
    } else {
      /**
       * берем значение с маркета
       */
      // console.log('🔴🔴f', f);
      const greed = greedCoefficient.get(currentName) ?? 0;

      if (typeof f.quotes === 'string') {
        throw new TypeError(`🔴 -> ${currentName}: f.quotes is not a number `);
      }

      const ratio = f.quotes;

      let tier = calculateTier(ratio);
      tier = adjustTier(tier, greed);
      tierMap.set(currentName, tier);
    }
  });

  return tierMap;
}

export { EX, getPrice, marketSync, price, tierMap };
