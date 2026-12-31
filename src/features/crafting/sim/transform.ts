// The «of Aldur» runes rewrite the item's elemental modifiers into the matching ones of another element.
import type { CraftData, PoolMod } from './data.ts';
import type { Item, Mod, Random } from './item.ts';

import { range, roll } from './item.ts';

const wording = /transforms all ([\w, ]+?) modifiers(?: on the item)? (?:in)?to equivalent (Fire|Cold|Lightning|Chaos) modifiers/iu;
const shape = (text: string) => text.replace(range, '#').replace(/\d+(?:\.\d+)?/gu, '#');

// The modifier of the same wording in the new element, nearest by level, rolled at the same place of its range.
function equivalent(data: CraftData, item: Item, mod: Mod, text: string, random: Random): Mod | undefined {
  const wanted = shape(text);
  const fitting = (entry: PoolMod) => entry.affix === mod.affix && shape(entry.text) === wanted && (entry.spawn.find(([tag]) => item.base.tags.includes(tag))?.[1] ?? 0) > 0;
  const found = data.mods.filter(fitting).sort((a, b) => Math.abs(a.level - mod.level) - Math.abs(b.level - mod.level))[0];
  if (found === undefined)
    return undefined;

  const old = [...mod.text.matchAll(range)].map(([, low, high], index) => Number(high) === Number(low) ? 0 : (mod.rolls[index]! - Number(low)) / (Number(high) - Number(low)));
  const fresh = [...found.text.matchAll(range)].map(([, low, high], index) => old[index] === undefined ? undefined : Math.round(Number(low) + old[index]! * (Number(high) - Number(low))));
  const rolls = roll(found.text, random).map((value, index) => fresh[index] ?? value);

  return { ...mod, group: found.group, text: found.text, ru: found.ru, level: found.level, tags: found.tags, rolls };
}

// Changes the item in place; says how many modifiers were rewritten.
export function transform(data: CraftData, item: Item, augment: string, random: Random): number {
  const line = data.augments.find(entry => entry.name === augment)?.effects.map(effect => effect.text).find(text => wording.test(text));
  const found = wording.exec(line ?? '');
  if (found === null)
    return 0;

  const from = new RegExp(`\\b(?:${found[1]!.split(/, | and /u).join('|')})\\b`, 'gu');
  let changed = 0;
  item.mods = item.mods.map((mod) => {
    const text = mod.text.replace(from, found[2]!);
    const next = text === mod.text || mod.hidden ? undefined : equivalent(data, item, mod, text, random);
    if (next)
      changed++;

    return next ?? mod;
  });

  return changed;
}
