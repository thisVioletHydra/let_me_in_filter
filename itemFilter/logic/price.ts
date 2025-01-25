import type { CurrencyID } from '~~@types/currency';
import type { BaseType, TierList } from '~~@types/itemfilter';
import { type CloclDateString, getCurrentDate } from '~~api/currency/utils';
import { db } from '~~db/connect';
import { tierList } from './tierList';
import { translateMe } from './translateMe';

const EX = 1;
const BALANCER = 0.01;
let DIV = 122.945 + BALANCER;

type PriceMap = Map<BaseType, `${number}/${number}`>;
type GreedCoefficientMap = Map<BaseType, number>;
type MarketQuantityMap = Map<BaseType, number>;

const price: PriceMap = new Map<BaseType, `${number}/${number}`>([
  // Distilled
  ['Distilled Ire', '103/48'],
  ['Distilled Guilt', '5/7'],
  ['Distilled Despair', '1/19'],
  ['Distilled Envy', '2/5'],
  ['Distilled Greed', '1/2'],
  ['Distilled Paranoia', '5/29'],
  ['Distilled Disgust', '3/20'],
  ['Distilled Fear', '1/58'],
  ['Distilled Suffering', '1/167'],
  ['Distilled Isolation', '1/514'],

  // Omen
  ['Omen of Sinistral Alchemy', '5/34'],
  ['Omen of Dextral Alchemy', '1/1'],
  ['Omen of Sinistral Coronation', '3/4'],
  ['Omen of Dextral Coronation', '9/2'],
  ['Omen of Refreshment', '3/1'],
  ['Omen of Resurgence', '1/10'],
  ['Omen of Corruption', '1/80'],
  ['Omen of Amelioration', '2/143'],
  ['Omen of Sinistral Exaltation', '1/5'],
  ['Omen of Dextral Exaltation', '2/3'],
  ['Omen of Greater Annulment', '1/4'],
  ['Omen of Whittling', `1/${DIV * 6}`],
  ['Omen of Sinistral Erasure', `1/${DIV * 10}`],
  ['Omen of Dextral Erasure', `1/${DIV * 11}`],
  ['Omen of Sinistral Annulment', `1/${DIV * 9}`],
  ['Omen of Dextral Annulment', `1/${DIV * 11}`],
  ['Omen of Greater Exaltation', '5/4'],

  // Catalyst
  ['Flesh Catalyst', '35/1'],
  ['Neural Catalyst', '2/1'],
  ['Carapace Catalyst', '500/17'],
  ['Adaptive Catalyst', '2/1'],
  ['Xoph\'s Catalyst', '52/3'],
  ['Tul\'s Catalyst', '49/11'],
  ['Esh\'s Catalyst', '6/1'],
  ['Uul-Netol\'s Catalyst', '24/1'],
  ['Reaver Catalyst', '26/5'],
  ['Sibilant Catalyst', '18/1'],
  ['Chayula\'s Catalyst', '63/10'],
  ['Skittering Catalyst', '24/1'],

  // Delirium
  ['Simulacrum', '1/230'],
  ['Simulacrum Splinter', '25/19'],

  // CurrencyShard
  ['Artificer\'s Shard', '6/1'],
  ['Transmutation Shard', '17/1'],
  ['Regal Shard', '50/1'],
  ['Chance Shard', '5/3'],

  // CurrencyQuality
  ['Glassblower\'s Bauble', '3/4'],
  ['Gemcutter\'s Prism', '3/7'],
  ['Blacksmith\'s Whetstone', '73/10'],
  ['Armourer\'s Scrap', '23/10'],
  ['Arcanist\'s Etcher', '5/1'],

  // CurrencyJeweller
  ['Lesser Jeweller\'s Orb', '22/1'],
  ['Greater Jeweller\'s Orb', '1/24'],
  ['Perfect Jeweller\'s Orb', `8/${DIV * 25}`],

  // CurrencyOrb
  ['Orb of Augmentation', '210/1'],
  ['Orb of Transmutation', '75/1'],
  ['Regal Orb', '2/1'],
  ['Exalted Orb', '1/1'],
  ['Chaos Orb', '1/5'],
  ['Vaal Orb', '2/1'],
  ['Orb of Alchemy', '99/50'],
  ['Divine Orb', `1/${DIV}`],
  ['Orb of Chance', '1/7'],
  ['Orb of Annulment', '1/4'],
  ['Artificer\'s Orb', '9/2'],

  // CurrencyMirror
  ['Mirror of Kalandra', `1/${DIV * 283}`],

  // LeagueBreach
  ['Breach Splinter', '4/1'],
  ['Breachstone', '1/73'],

  // Rune
  ['Desert Rune', '20/1'],
  ['Glacial Rune', '19/1'],
  ['Storm Rune', '25/2'],
  ['Iron Rune', '80/23'],
  ['Iron Rune', '80/23'],
  ['Body Rune', '22/1'],
  ['Mind Rune', '33/1'],
  ['Vision Rune', '40/1'],
  ['Inspiration Rune', '13/1'],
  ['Stone Rune', '29/1'],
  ['Rebirth Rune', '13/1'],

  // Soul Core of Tacati
  ['Soul Core of Topotante', '4/23'],
  ['Soul Core of Tacati', '4/22'],
  ['Soul Core of Opiloti', '4/23'],
  ['Soul Core of Jiquani', '4/23'],
  ['Soul Core of Zalatl', '1/13'],
  ['Soul Core of Citaqualotl', '1/5'],
  ['Soul Core of Puhuarte', '4/21'],
  ['Soul Core of Tzamoto', '1/6'],
  ['Soul Core of Xopec', '1/6'],
  ['Soul Core of Quipolatl', '1/6'],
  ['Soul Core of Ticaba', '4/23'],
  ['Soul Core of Atmohua', '39/25'],
  ['Soul Core of Cholotl', '12/7'],
  ['Soul Core of Zantipi', '3/1'],
  ['Soul Core of Azcapa', '1/300'],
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

  return numerator / denominator;
}

const tierMap: Map<BaseType, TierList> = new Map();

function fallbackDay(clock: CloclDateString) {
  // Преобразуем строку в объект Date
  const date = new Date(clock.split('.').reverse().join('-'));

  // Откатываем дату на один день назад
  date.setDate(date.getDate() - 1);

  // Преобразуем объект Date обратно в строку в формате "dd.mm.yyyy"
  const formattedDate = `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`;

  console.log('Новая дата:', formattedDate);

  return formattedDate;
}

async function marketSync() {
  type qsliteBD = {
    date: string
    currency: CurrencyID
    quotes: string
  };

  const currentDate = getCurrentDate();
  const dbquery = db.query(`SELECT * FROM exchange_currency WHERE date = $currentDate`);

  let list = dbquery.all({ $currentDate: currentDate }) as qsliteBD[];
  if (list.length === 0) {
    list = dbquery.all({ $currentDate: fallbackDay(currentDate) }) as qsliteBD[];
  }

  DIV = Number(list.find((f) => f.currency === 'divine')?.quotes) + BALANCER;
  if (typeof DIV !== 'number' || Number.isNaN(DIV)) {
    throw new TypeError('DIV is not a number');
  }
  console.log(`[LOG] DIV`, `<${typeof DIV}>`, DIV);

  return list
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
}

async function getPrice(): Promise<Map<BaseType, TierList>> {
  const listMarket = await marketSync();

  price.forEach((value, f) => {
    const hasCurrency = listMarket.find((g) => g.currency === f);

    if (hasCurrency !== undefined) {
      const greed = greedCoefficient.get(f) ?? 0;

      let tier = calculateTier(Number(hasCurrency.quotes));
      tier = adjustTier(tier, greed);
      tierMap.set(f, tier);
    } else {
      const ratio = EX / parsePrice(value);
      const greed = greedCoefficient.get(f) ?? 0;

      let tier = calculateTier(ratio);
      tier = adjustTier(tier, greed);
      tierMap.set(f, tier);
    }
  });

  return tierMap;
}

export { EX, getPrice, price, tierMap };
