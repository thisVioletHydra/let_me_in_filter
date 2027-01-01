// Approximate modifier weights from PoE2DB. The game publishes none. In 1.0 new/moved
// modifiers can have a placeholder 1; the simulator keeps the numeric source weight,
// but it must not be presented as a measured in-game probability.
import type { Base, CraftData, PoolMod } from './data.ts';

export type CraftWeights = { checked: string, source: string, license: string, pages: Record<string, Record<string, number>> };

const plurals: Record<string, string> = {
  'Amulet': 'Amulets',
  'Ring': 'Rings',
  'Belt': 'Belts',
  'Body Armour': 'Body_Armours',
  'Helmet': 'Helmets',
  'Gloves': 'Gloves',
  'Boots': 'Boots',
  'Shield': 'Shields',
  'Buckler': 'Bucklers',
  'Focus': 'Foci',
  'Quiver': 'Quivers',
  'Wand': 'Wands',
  'Staff': 'Staves',
  'Sceptre': 'Sceptres',
  'Bow': 'Bows',
  'Crossbow': 'Crossbows',
  'Spear': 'Spears',
  'Warstaff': 'Quarterstaves',
  'Talisman': 'Talismans',
  'One Hand Mace': 'One_Hand_Maces',
  'Two Hand Mace': 'Two_Hand_Maces',
  'One Hand Sword': 'One_Hand_Swords',
  'Two Hand Sword': 'Two_Hand_Swords',
  'One Hand Axe': 'One_Hand_Axes',
  'Two Hand Axe': 'Two_Hand_Axes',
  'Dagger': 'Daggers',
  'Claw': 'Claws',
  'Flail': 'Flails',
};

// PoE2DB splits armour by attribute: Gloves_str, Gloves_dex_int and so on.
export function weightPage(base: Base): string {
  const name = plurals[base.cls] ?? base.cls;
  const attributes = base.tags.map(tag => /^((?:str|dex|int)(?:_(?:str|dex|int))*)_(?:armour|shield)$/u.exec(tag)?.[1]).find(Boolean);

  // Bucklers and foci have one page each, shields have their own page names.
  if (base.cls === 'Shield')
    return { str: 'Tower_Shields', str_int: 'Crest_Shields', str_dex: 'Targes' }[attributes ?? ''] ?? name;

  return attributes === undefined || base.cls === 'Buckler' || base.cls === 'Focus' ? name : `${name}_${attributes}`;
}

export const textShape = (text: string): string => text.toLowerCase().replace(/\(-?[\d.]+[—–-]-?[\d.]+\)|\d+(?:\.\d+)?/gu, '#').replace(/[^a-z#%]+/gu, ' ').trim();
export const weightKey = (affix: string, group: string, level: number, text: string): string => `${affix}|${group}|${level}|${textShape(text)}`;

export function weightOf(data: CraftData, base: Base, mod: PoolMod): number | undefined {
  return data.weights?.[weightPage(base)]?.[weightKey(mod.affix, mod.group, mod.level, mod.text)];
}

// A roll by weight. A modifier PoE2DB does not list (abyss ones mostly) weighs as the average of the listed;
// without any weights every option is equal.
export function pickWeighted(data: CraftData, base: Base, list: PoolMod[], random: () => number): PoolMod {
  const page = data.weights?.[weightPage(base)];
  const listed = list.map(mod => page?.[weightKey(mod.affix, mod.group, mod.level, mod.text)]);
  const known = listed.filter(weight => weight !== undefined);
  const mean = known.length ? known.reduce((sum, weight) => sum + weight, 0) / known.length : 1;
  let left = random() * listed.reduce<number>((sum, weight) => sum + (weight ?? mean), 0);
  const index = listed.findIndex(weight => (left -= weight ?? mean) < 0);

  return list[index < 0 ? list.length - 1 : index]!;
}

type Share = { affix: 'p' | 's', text: string, ru?: string, share: number, placeholder: boolean };

// Spawn tags decide eligibility. A positive source weight of 1 may be a placeholder
// rather than a measured weight; it is not evidence that the affix cannot roll.
function rollable(mod: PoolMod, base: Base, level: number, weight: number): boolean {
  const spawns = (mod.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0;

  return spawns && !mod.abyss && mod.level <= level && weight > 0;
}

// Chance of each modifier group to be the one rolled on its side of an empty item.
export function shares(mods: PoolMod[], weights: CraftWeights, base: Base, level: number): Share[] | undefined {
  const page = weights.pages[weightPage(base)];
  if (page === undefined)
    return undefined;

  const groups = new Map<string, { affix: 'p' | 's', text: string, ru?: string, level: number, weight: number, placeholder: boolean }>();

  for (const mod of mods) {
    const weight = page[weightKey(mod.affix, mod.group, mod.level, mod.text)];
    if (weight === undefined || !rollable(mod, base, level, weight))
      continue;

    const key = `${mod.affix}|${mod.group}`;
    const found = groups.get(key) ?? { affix: mod.affix, text: mod.text, ru: mod.ru, level: -1, weight: 0, placeholder: false };
    found.weight += weight;
    found.placeholder ||= weight === 1;
    if (mod.level > found.level)
      Object.assign(found, { text: mod.text, ru: mod.ru, level: mod.level });

    groups.set(key, found);
  }

  const total = { p: 0, s: 0 };

  for (const group of groups.values())
    total[group.affix] += group.weight;

  return [...groups.values()].map(group => ({ affix: group.affix, text: group.text, ru: group.ru, share: group.weight / total[group.affix], placeholder: group.placeholder }))
    .sort((a, b) => b.share - a.share);
}
