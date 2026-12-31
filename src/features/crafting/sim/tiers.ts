// Tier of a modifier on its item, numbered as the game does: T1 is the best there is for this base,
// whether or not the item level lets it roll.
import type { CraftData, PoolMod } from './data.ts';
import type { Item, Mod } from './item.ts';

import { range } from './item.ts';
import { textShape } from './weights.ts';

type Tier = {
  tier: number,
  of: number,
  // Only the Genesis Tree gives it; the game writes «Tier 1» on any step of such a ladder.
  grown: boolean,
  // The best tier the item level allows, and the level the first tier asks for.
  best: number | undefined,
  needs: number,
  // What this tier rolls, one entry for each number of the line.
  ranges: string[],
  // Every tier of the ladder, the best first.
  ladder: { ranges: string[], level: number }[],
};

const rangesOf = (text: string) => [...text.matchAll(range)].map(([, low, high]) => `${low}—${high}`);

// An essence line carries no level of its own: it is the tier with the same numbers, if there is one.
export function tierOf(data: CraftData, item: Item, mod: Mod): Tier | undefined {
  if (mod.hidden)
    return undefined;

  const fits = (entry: Omit<PoolMod, 'spawn'> & { spawn?: PoolMod['spawn'] }) => entry.spawn === undefined || (entry.spawn.find(([tag]) => item.base.tags.includes(tag))?.[1] ?? 0) > 0;
  const same = (entry: Omit<PoolMod, 'spawn'>) => entry.affix === mod.affix && entry.text === mod.text;
  const rolled = data.mods.find(entry => same(entry) && fits(entry));
  // What only the Genesis Tree gives has a ladder of its own.
  const source = rolled ? data.mods : ['Ring', 'Amulet', 'Belt'].includes(item.base.cls) ? data.grown : [];
  const own = rolled ?? source.find(same);
  if (own === undefined)
    return undefined;

  // Abyss modifiers have a ladder of their own.
  const ladder = source
    .filter(entry => entry.affix === own.affix && entry.group === own.group && !('abyss' in entry && entry.abyss) === !('abyss' in own && own.abyss) && textShape(entry.text) === textShape(own.text) && fits(entry))
    .sort((a, b) => b.level - a.level);
  const best = ladder.findIndex(entry => entry.level <= item.level);

  return { tier: ladder.indexOf(own) + 1, of: ladder.length, grown: rolled === undefined, best: best < 0 ? undefined : best + 1, needs: ladder[0]!.level, ranges: rangesOf(own.text), ladder: ladder.map(entry => ({ ranges: rangesOf(entry.text), level: entry.level })) };
}

export function tierHint(found: Tier, level: number): string {
  const ceiling = found.best === 1
    ? `На ilvl ${level} доступен T1.`
    : `На ilvl ${level} максимум ${found.best === undefined ? 'никакой' : `T${found.best}`}, для T1 нужен ilvl ${found.needs}.`;

  return `Тир ${found.tier} из ${found.of}. ${ceiling}`;
}
