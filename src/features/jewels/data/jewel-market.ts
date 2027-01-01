// Ручной срез общедоступного диапазона 1–5 Divine. POE2FUN наблюдает снятие
// объявлений, а не факт оплаты. Не используем этот набор как текущие котировки.
export const marketDay = '2027-01-01';
export const marketLeague = 'Conquerors of Wraeclast';
export const priceKind = 'last-ask';

export type JewelMarketExample = {
  name: string,
  itemLevel: number,
  lastAskDivine: number,
  mods: readonly string[],
};

export type JewelMarketEntry = {
  sourceUrl: string,
  total: number,
  budgetCount: number,
  examples: readonly JewelMarketExample[],
};

type JewelMarketBase = 'ruby' | 'emerald' | 'sapphire' | 'diamond';

export const jewelMarket: Readonly<Record<JewelMarketBase, JewelMarketEntry>> = {
  ruby: {
    sourceUrl: 'https://poe2fun.com/gearHistory/jewels?base=Ruby',
    total: 33,
    budgetCount: 5,
    examples: [
      { name: 'Spirit Wound', itemLevel: 80, lastAskDivine: 1, mods: ['Critical damage bonus: 14%', 'Life regeneration rate: 7%', 'Attack damage: 12%', 'Melee damage: 11%'] },
      { name: 'Rapture Prism', itemLevel: 81, lastAskDivine: 1, mods: ['Critical damage bonus: 18%', 'Minion physical damage reduction: 12%', 'Fire resistance penetration: 8%', 'Maximum Rage: +2'] },
    ],
  },
  emerald: {
    sourceUrl: 'https://poe2fun.com/gearHistory/jewels?base=Emerald',
    total: 194,
    budgetCount: 22,
    examples: [
      { name: 'Spirit Pause', itemLevel: 81, lastAskDivine: 5, mods: ['Lightning damage: 10%', 'Critical damage bonus: 16%', 'Attack damage: 12%', 'Attack speed: 2%'] },
      { name: 'Dusk Cut', itemLevel: 78, lastAskDivine: 1, mods: ['Bow damage: 12%', 'Projectile damage: 8%', 'Ignite, Shock and Chill duration: 8%', 'Attack speed: 4%'] },
    ],
  },
  sapphire: {
    sourceUrl: 'https://poe2fun.com/gearHistory/jewels?base=Sapphire',
    total: 444,
    budgetCount: 29,
    examples: [
      { name: 'Loath Drop', itemLevel: 69, lastAskDivine: 3, mods: ['Critical damage bonus: 13%', 'Mana regeneration rate: 10%', 'Elemental damage: 8%', 'Maximum Energy Shield: 18%'] },
      { name: 'Fulgent Stone', itemLevel: 81, lastAskDivine: 3, mods: ['Minion damage: 10%', 'Damage recouped as life: 2%', 'Minion critical damage bonus: 24%', 'Offering maximum life: 22%'] },
    ],
  },
  diamond: {
    sourceUrl: 'https://poe2fun.com/gearHistory/jewels?base=Diamond',
    total: 15,
    budgetCount: 8,
    examples: [
      { name: 'Soul Bliss', itemLevel: 76, lastAskDivine: 1, mods: ['Evasion rating: 16%', 'Attack speed: 3%', 'Attack damage: 12%', 'Mark use speed: 8%'] },
      { name: 'Phoenix Shard', itemLevel: 62, lastAskDivine: 1, mods: ['Movement speed: 2%', 'Maximum Energy Shield: 18%', 'Spear damage: 12%', 'Flask life recovery: 8%'] },
    ],
  },
};

export function marketForJewel(base: string, league: string): JewelMarketEntry | undefined {
  if (league !== marketLeague || !Object.hasOwn(jewelMarket, base))
    return undefined;

  return jewelMarket[base as JewelMarketBase];
}
