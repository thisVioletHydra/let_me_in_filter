// Tier of a modifier on its item, numbered as the game does: T1 is the best there is for this base,
// whether or not the item level lets it roll.
import type { CraftData, PoolMod } from './data.ts';
import { range } from './item.ts';
import type { Item, Mod } from './item.ts';
import { textShape } from './weights.ts';

export type Tier = {
  tier: number, of: number,
  // The best tier the item level allows, and the level the first tier asks for.
  best: number | undefined, needs: number,
  // What this tier rolls, one entry for each number of the line.
  ranges: string[],
};

// An essence line carries no level of its own: it is the tier with the same numbers, if there is one.
export function tierOf(data: CraftData, item: Item, mod: Mod): Tier | undefined {
  if (mod.hidden)
    return undefined;

  const fits = (entry: PoolMod) => (entry.spawn.find(([tag]) => item.base.tags.includes(tag))?.[1] ?? 0) > 0;
  const own = data.mods.find(entry => entry.affix === mod.affix && entry.text === mod.text && fits(entry));
  if (own === undefined)
    return undefined;

  // Abyss modifiers have a ladder of their own.
  const ladder = data.mods
    .filter(entry => entry.affix === own.affix && entry.group === own.group && !entry.abyss === !own.abyss && textShape(entry.text) === textShape(own.text) && fits(entry))
    .sort((a, b) => b.level - a.level);
  const best = ladder.findIndex(entry => entry.level <= item.level);

  return { tier: ladder.indexOf(own) + 1, of: ladder.length, best: best < 0 ? undefined : best + 1, needs: ladder[0]!.level, ranges: [...own.text.matchAll(range)].map(([, low, high]) => `${low}—${high}`) };
}

export function tierHint(found: Tier, level: number): string {
  const ceiling = found.best === 1
    ? `На ilvl ${level} доступен T1.`
    : `На ilvl ${level} максимум ${found.best === undefined ? 'никакой' : `T${found.best}`}, для T1 нужен ilvl ${found.needs}.`;

  return `Тир ${found.tier} из ${found.of}. ${ceiling}`;
}
