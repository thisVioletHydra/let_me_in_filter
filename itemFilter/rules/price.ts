import type { BaseType, TierList } from '../../@types/itemfilter';
import { tierList } from './tierList';

const EX = 1;
const DIV = 98;

type PriceMap = Map<BaseType, `${number}/${number}`>;
type GreedCoefficientMap = Map<BaseType, number>;
type MarketQuantityMap = Map<BaseType, number>;

const price: PriceMap = new Map([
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
  ['Greater Jeweller\'s Orb', '1/38'],
  ['Perfect Jeweller\'s Orb', `8/${DIV * 25}`],

  // CurrencyOrb
  ['Orb of Augmentation', '210/1'],
  ['Orb of Transmutation', '75/1'],
  ['Regal Orb', '2/1'],
  ['Exalted Orb', '1/1'],
  ['Chaos Orb', '12/25'],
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
]);

const greedCoefficient: GreedCoefficientMap = new Map<BaseType, number>([
  ['Lesser Jeweller\'s Orb', 1],
  ['Vaal Orb', 1],
  ['Orb of Alchemy', 1],
  ['Exalted Orb', 1],
  ['Breach Splinter', 1],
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
    case ratio >= 100: return 'SS';
    case ratio >= 10: return 'S';
    case ratio >= 5: return 'A';
    case ratio >= 2: return 'B';
    case ratio >= 1: return 'C';
    case ratio >= 0.5: return 'D';
    case ratio >= 0.1: return 'E';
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

function getPrice(): Map<BaseType, TierList> {
  price.forEach((value, f) => {
    const ratio = EX / parsePrice(value);
    const greed = greedCoefficient.get(f) ?? 0; // Если коэффициент жадности не указан, используем 0
    const quantity = marketQuantity.get(f) ?? 100; // Если количество не указано, используем 100
    let tier = calculateTier(ratio);
    tier = adjustTier(tier, greed);
    tierMap.set(f, tier);
  });

  return tierMap;
}

export { EX, getPrice, price, tierMap };
