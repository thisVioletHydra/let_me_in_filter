import type { Affix, Base, CraftData } from './data.ts';
import type { Item, Mod } from './item.ts';

import { affixName } from './affix-names.ts';

// The trade-site text may omit Rarity but retains the generated magic item's affix name(s).
// These come from the same RePoE name field as the modifier pool: https://repoe-fork.github.io/poe2/mods.json
const clean = (name: string) => name.trim().replace(/[’‘]/gu, "'").toLowerCase();

function matchesName(data: CraftData, base: Base, level: number, mod: Mod, name: string): boolean {
  // A crafted, fractured or otherwise special property is not evidence for a normal magic affix.
  const special = [mod.crafted, mod.fractured, mod.desecrated, mod.blood, mod.forge, mod.vaal, mod.hidden].some(Boolean);
  if (!name || special)
    return false;

  return data.mods.some(entry => !entry.abyss && entry.affix === mod.affix && entry.level === mod.level
    && entry.level <= level && entry.group === mod.group && entry.text === mod.text
    && (entry.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0
    && clean(affixName(entry)) === clean(name));
}

export function pastedRarity(data: CraftData, base: Base, level: number, lines: string[], start: number, mods: Mod[], unknown: string[]): Item['rarity'] {
  // The in-game clipboard has an authoritative Rarity line; do not infer from its name or number of mods.
  const explicit = lines.map(line => /^Rarity:\s*(Normal|Magic|Rare|Unique)\s*$/iu.exec(line)?.[1]).find(Boolean);
  if (explicit)
    return explicit.toLowerCase() as Item['rarity'];

  if (mods.length === 0)
    return 'normal';

  // Unread modifiers or a separate rare name before the base make a headerless title ambiguous.
  const separateName = lines.slice(0, start).some(line => !/^(?:Item Class:|Rarity:|-{3,}$)/iu.test(line));
  const invalidCount = mods.length > 2;
  if (unknown.length || invalidCount || separateName)
    return 'rare';

  const title = lines[start] ?? '';
  const offset = title.indexOf(base.name);
  const prefixBoundary = offset === 0 || title[offset - 1] === ' ';
  const suffixBoundary = title.length === offset + base.name.length || title[offset + base.name.length] === ' ';
  if (offset < 0 || !prefixBoundary || !suffixBoundary)
    return 'rare';

  const names = { p: title.slice(0, offset).trim(), s: title.slice(offset + base.name.length).trim() };
  // Both the sides and the affix names must match. Counting one property alone would turn many
  // genuine rare items into magic; a suffix-only item has no prefix name and vice versa.
  const affixes: Affix[] = ['p', 's'];
  const matched = affixes.every(affix => {
    const side = mods.filter(mod => mod.affix === affix);

    return names[affix] ? side.length === 1 && matchesName(data, base, level, side[0]!, names[affix]) : side.length === 0;
  });

  return matched ? 'magic' : 'rare';
}
