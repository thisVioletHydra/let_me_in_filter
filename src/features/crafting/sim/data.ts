export type Affix = 'p' | 's';
export type Base = { name: string, art?: string, stats?: { damage?: number[], time?: number, crit?: number, armour?: number, evasion?: number, shield?: number, added?: { type: string, min: number, max: number }[], convert?: { type: string, percent: number }[] }, cls: string, level: number, tags: string[], implicits: string[], grants?: { en: string, ru: string }[], ru?: string, implicitsRu: string[] };
export type PoolMod = { affix: Affix, level: number, group: string, text: string, ru?: string, tags: string[], spawn: [string, number][], abyss?: boolean };
type Essence = { name: string, upgrade: boolean, fractured: boolean, effects: { on: string, text: string, ru?: string, affix: Affix | null, group: string, tags: string[] }[] };
export type Augment = { name: string, kind: string, art?: string, effects: { on: string, text: string, ru?: string }[] };
// A mark of a Bloodvial takes the place of a suffix.
export type Bloodmark = { vials: string[], level: number, group: string, text: string, ru?: string, spawn: string[] };
export type CraftData = { grown: Omit<PoolMod, 'spawn'>[], bloodmarks: Bloodmark[], vials: { name: string, art?: string }[], checked: string, bases: Base[], mods: PoolMod[], essences: Essence[], augments: Augment[], weights?: Record<string, Record<string, number>> };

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
  // Targets as the augments word them.
  'Martial Or Caster Weapon': [...martial, ...casterWeapons],
  'Martial Weapon Wand': [...martial, 'Wand'],
  'Crossbow Bow': ['Crossbow', 'Bow'],
  'Maces': ['One Hand Mace', 'Two Hand Mace'],
  'Sword': ['One Hand Sword', 'Two Hand Sword'],
  'Targe': ['Shield'],
  'Non-parrying Shields': ['Shield'],
};

// «Belt, Body Armour, Helmet or Shield» and the like, as essences and runes name their targets.
export function fits(phrase: string, cls: string): boolean {
  return phrase === 'Equipment' || phrase === 'All' || phrase.split(/, | or /u).some(word => word === cls || (words[word]?.includes(cls) ?? false));
}

// Everything an augment gives an item of this class: its line for all equipment and for the kind add up.
// Entries without a line of their own (only a «bonded» bonus) give nothing.
export function augmentEffect(augment: Augment | undefined, cls: string, also: string[] = []): { text: string, ru: string } | undefined {
  const found = augment?.effects.filter(entry => entry.text && [cls, ...also].some(kind => fits(entry.on, kind))) ?? [];
  if (found.length === 0)
    return undefined;

  return { text: found.map(entry => entry.text).join('\n'), ru: found.map(entry => entry.ru ?? entry.text).join('\n') };
}
