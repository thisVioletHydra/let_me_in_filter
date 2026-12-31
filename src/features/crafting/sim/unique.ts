// A unique item is its own list of lines: no prefixes or suffixes, only values within ranges. What may
// be done to it is narrower than for a rare one, and some uniques rewrite what their sockets take.
import type { Augment } from './data.ts';
import type { Item, Mod, Random } from './item.ts';

import { augmentEffect } from './data.ts';
import { range, roll } from './item.ts';

export const isUnique = (item: Item) => item.rarity === 'unique';

// The extra classes a unique borrows its augment effects from, and whether it takes Soul Cores only.
const says = (item: Item, pattern: RegExp) => item.mods.flatMap(mod => pattern.exec(mod.text)?.slice(1) ?? []);
export const soulCoresOnly = (item: Item) => item.mods.some(mod => /^Only Soul Cores can be Socketed/iu.test(mod.text));
export const alsoAs = (item: Item) => says(item, /bonuses from Socketed .+ as though it was also (.+)$/iu);

// What an augment gives in this very item.
export function effectIn(item: Item, augment: Augment | undefined): { text: string, ru: string } | undefined {
  if (augment && augment.kind !== 'SoulCore' && soulCoresOnly(item))
    return undefined;

  return augmentEffect(augment, item.base.cls, alsoAs(item));
}

// The line of the advanced copy, «+82(66-100) to …», as a modifier with a range and a rolled value.
export function uniqueMod(line: string, vaal: boolean): Mod {
  const rolls: number[] = [];
  const text = line.replace(/(\d+(?:\.\d+)?)\((-?[\d.]+)-(-?[\d.]+)\)/gu, (_, value: string, low: string, high: string) => {
    rolls.push(Number(value));

    return `(${low}-${high})`;
  });

  return { affix: 'p', group: `unique ${text}`, text, rolls, level: 0, tags: [], unique: true, ...vaal ? { vaal: true } : {} };
}

// A Vaal Orb on a unique (maxroll, odds not published, taken equal): nothing, values pushed by
// 0.78–1.22, an enchantment, or a socket above the limit (wands and staves: quality up to 23%).
export function divineBeyond(item: Item, random: Random): void {
  for (const mod of item.mods) {
    const scale = 0.78 + random() * 0.44;
    mod.rolls = (mod.rolls.length === [...mod.text.matchAll(range)].length ? mod.rolls : roll(mod.text, random)).map(value => Math.round(value * scale));
  }
}
