// What the window of bases shows and in which order.
import type { Base } from './sim/index.ts';

import { filterBases } from '#features/craft-bases/craft-bases.ts';

export function defence(base: Base): string {
  const stats = base.stats;

  return [stats?.armour ? 'Armour' : '', stats?.evasion ? 'Evasion' : '', stats?.shield && base.cls !== 'Shield' ? 'Energy Shield' : ''].filter(Boolean).join(' + ');
}

export function mainNumber(base: Base): string {
  const stats = base.stats;
  if (stats?.damage) {
    const [min, max] = stats.damage;

    return `урон ${min}–${max}`;
  }

  return [stats?.armour ? `бр. ${stats.armour}` : '', stats?.evasion ? `укл. ${stats.evasion}` : '', stats?.shield ? `ES ${stats.shield}` : ''].filter(Boolean).join(' / ');
}

// Recently taken first, then the bases worth crafting, then from the strongest down.
export function rankBases(bases: Base[], recent: string[]): Base[] {
  const rank = (base: Base) => recent.includes(base.name) ? recent.indexOf(base.name) : filterBases.includes(base.name) ? 10 : 20;

  return [...bases].sort((a, b) => rank(a) - rank(b) || b.level - a.level || a.name.localeCompare(b.name));
}

// Runeforged and Runemastered copies are not offered: a pasted one is still read and crafted.
export const offered = (bases: Base[]) => bases.filter(base => !/^Rune(?:forged|mastered) /u.test(base.name));

export function findBases(bases: Base[], query: string): Base[] {
  const needle = query.trim().toLowerCase();

  const names = (base: Base) => [base.name.toLowerCase(), base.ru?.toLowerCase() ?? ''];
  // The base typed in full comes first, then those that begin with the words.
  const closeness = (base: Base) => names(base).includes(needle) ? 0 : names(base).some(name => name.startsWith(needle)) ? 1 : 2;

  const matches = bases.filter(base => names(base).some(name => name.includes(needle))
    || [...base.implicits, ...base.implicitsRu].some(line => line.toLowerCase().includes(needle)));

  return rankBases(matches, []).sort((a, b) => closeness(a) - closeness(b));
}
