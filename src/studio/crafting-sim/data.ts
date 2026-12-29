export type Affix = 'p' | 's';
export type Base = { name: string, art?: string, stats?: { damage?: number[], time?: number, crit?: number, armour?: number, evasion?: number, shield?: number }, cls: string, level: number, tags: string[], implicits: string[], ru?: string, implicitsRu: string[] };
export type PoolMod = { affix: Affix, level: number, group: string, text: string, ru?: string, tags: string[], spawn: [string, number][], abyss?: boolean };
export type Essence = { name: string, upgrade: boolean, fractured: boolean, effects: { on: string, text: string, ru?: string, affix: Affix | null, group: string, tags: string[] }[] };
export type Augment = { name: string, kind: string, art?: string, effects: { on: string, text: string, ru?: string }[] };
export type CraftData = { checked: string, bases: Base[], mods: PoolMod[], essences: Essence[], augments: Augment[], weights?: Record<string, Record<string, number>> };

const oneHanded = ['One Hand Mace', 'One Hand Sword', 'One Hand Axe', 'Flail', 'Dagger', 'Claw', 'Spear'];
const twoHanded = ['Two Hand Mace', 'Two Hand Sword', 'Two Hand Axe', 'Warstaff', 'Talisman'];
const melee = [...oneHanded, ...twoHanded];
export const martial = [...melee, 'Bow', 'Crossbow'];
export const casterWeapons = ['Wand', 'Staff', 'Sceptre'];
export const armours = ['Body Armour', 'Helmet', 'Gloves', 'Boots', 'Shield', 'Buckler', 'Focus'];
export const jewellery = ['Ring', 'Amulet'];

const words: Record<string, string[]> = {
  'Armour': armours,
  'Jewellery': jewellery,
  'Martial Weapon': martial,
  'Melee Weapon': melee,
  'Ranged Weapon': ['Bow', 'Crossbow'],
  'One Handed Melee Weapon': oneHanded,
  'Two Handed Melee Weapon': twoHanded,
  'Weapons': [...martial, ...casterWeapons],
  'Caster Weapon': ['Wand', 'Staff'],
  'Shield': ['Shield', 'Buckler'],
  'Mace': ['One Hand Mace', 'Two Hand Mace'],
  'Quarterstaff': ['Warstaff'],
  'Trap': [],
};

// «Belt, Body Armour, Helmet or Shield» and the like, as essences and runes name their targets.
export function fits(phrase: string, cls: string): boolean {
  return phrase === 'Equipment' || phrase.split(/, | or /u).some(word => word === cls || (words[word]?.includes(cls) ?? false));
}
