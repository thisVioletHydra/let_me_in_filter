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

// Independent estimate for one ordinary Focus prefix in 1.0.1. Keep PoE2DB's
// source weight intact. The endpoints are sensitivity cases, not a confidence interval.
export const focusSpellEstimate = {
  patch: '1.0.1',
  checked: '2027-01-01',
  source: 'https://poecraftingsolver.com/mods/foci/',
  weight: 500,
  low: 100,
  high: 1000,
} as const;

export function estimateFor(base: Base, mod: PoolMod, raw: number | undefined) {
  return raw === 1 && base.cls === 'Focus' && !mod.abyss
    && mod.affix === 'p' && mod.group === 'IncreaseSocketedGemLevel' && mod.level === 33
    && mod.text === '+1 to Level of all Spell Skills' ? focusSpellEstimate : undefined;
}

export function effectiveWeightOf(data: CraftData, base: Base, mod: PoolMod): number | undefined {
  const raw = weightOf(data, base, mod);

  return estimateFor(base, mod, raw)?.weight ?? raw;
}

// A roll by weight. A modifier PoE2DB does not list (abyss ones mostly) weighs as the average of the listed;
// without any weights every option is equal.
export function pickWeighted(data: CraftData, base: Base, list: PoolMod[], random: () => number): PoolMod {
  const listed = list.map(mod => effectiveWeightOf(data, base, mod));
  const known = listed.filter(weight => weight !== undefined);
  const mean = known.length ? known.reduce((sum, weight) => sum + weight, 0) / known.length : 1;
  let left = random() * listed.reduce<number>((sum, weight) => sum + (weight ?? mean), 0);
  const index = listed.findIndex(weight => (left -= weight ?? mean) < 0);

  return list[index < 0 ? list.length - 1 : index]!;
}

type Share = { affix: 'p' | 's', text: string, ru?: string, share: number, placeholder: boolean, conditional: boolean, estimate?: typeof focusSpellEstimate, sensitivity?: [number, number] };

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

  const groups = new Map<string, { affix: 'p' | 's', text: string, ru?: string, level: number, weight: number, placeholder: boolean, estimate?: typeof focusSpellEstimate }>();
  const uncertain = { p: false, s: false };

  for (const mod of mods) {
    const weight = page[weightKey(mod.affix, mod.group, mod.level, mod.text)];
    if (rollable(mod, base, level, weight ?? 1) === false)
      continue;

    const estimate = estimateFor(base, mod, weight);
    uncertain[mod.affix] ||= weight === undefined || weight === 1;
    if (weight === undefined)
      continue;

    const key = `${mod.affix}|${mod.group}`;
    const found = groups.get(key) ?? { affix: mod.affix, text: mod.text, ru: mod.ru, level: -1, weight: 0, placeholder: false };
    found.weight += estimate?.weight ?? weight;
    found.placeholder ||= weight === 1;
    if (estimate) found.estimate = estimate;

    if (mod.level > found.level)
      Object.assign(found, { text: mod.text, ru: mod.ru, level: mod.level });

    groups.set(key, found);
  }

  const total = { p: 0, s: 0 };

  for (const group of groups.values())
    total[group.affix] += group.weight;

  return [...groups.values()].map(group => ({ affix: group.affix, text: group.text, ru: group.ru, share: group.weight / total[group.affix], placeholder: group.placeholder, conditional: uncertain[group.affix], estimate: group.estimate,
    sensitivity: group.estimate ? [
      (group.weight - group.estimate.weight + group.estimate.low) / (total[group.affix] - group.estimate.weight + group.estimate.low),
      (group.weight - group.estimate.weight + group.estimate.high) / (total[group.affix] - group.estimate.weight + group.estimate.high),
    ] as [number, number] : undefined }))
    .sort((a, b) => b.share - a.share);
}
