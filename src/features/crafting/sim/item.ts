// The item of the craft emulator and what its modifiers are made of.
import type { Affix, Base, CraftData, PoolMod } from './data.ts';

import { pickWeighted } from './weights.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };

export type Mod = {
  affix: Affix,
  group: string,
  text: string,
  ru?: string,
  rolls: number[],
  level: number,
  tags: string[],
  fractured?: boolean,
  crafted?: boolean,
  desecrated?: boolean,
  hidden?: boolean,
  // The Mark determines an exact replacement slot; its tier enhancement is not quantified.
  markReplacement?: boolean,
  markRevealEstimate?: boolean,
  // Provenance only, not an assumed numeric cutoff for a later reveal.
  markSource?: { affix: Affix, group: string, text: string, level: number },
  blood?: boolean,
  forge?: string,
  unique?: boolean,
  vaal?: boolean,
  origin?: string[],
  options?: Mod[],
  rerolled?: boolean,
};
export type Item = {
  base: Base,
  level: number,
  rarity: 'normal' | 'magic' | 'rare' | 'unique',
  mods: Mod[],
  quality: number,
  catalyst: string,
  sockets: (string | null)[],
  enchant?: string,
  name?: string,
  flavour?: string,
  // The value each implicit of the base rolled; a line nobody read keeps its range.
  implicitRolls?: (number[] | undefined)[],
  grant?: number,
  corrupted?: boolean,
  twiceCorrupted?: boolean,
  sanctified?: boolean,
  mirrored?: boolean,
  destroyed?: boolean,
};
export type Result = { item: Item, message: string, ok: boolean, used: string[] };
export type Random = () => number;
// The current Fracturing Orb cannot be used on Fractured items, including a crafted fracture.
export const hasFracture = (item: Item): boolean => item.mods.some(mod => mod.fractured);
export const fractureBlockedReason = {
  ru: 'На предмете уже есть расколотое свойство',
  en: 'Item already has a fractured modifier',
};
export function blockedCurrency(item: Item, name: string) {
  return name === 'Fracturing Orb' && hasFracture(item) ? fractureBlockedReason : undefined;
}

export const catalysts: Record<string, string[]> = consumables.catalysts;

export function newItem(base: Base, level: number, random: Random = Math.random): Item {
  return { base, level, rarity: 'normal', mods: [], quality: 0, catalyst: '', sockets: [], implicitRolls: rollImplicits(base, random), grant: rollGrant(base, random) };
}

export const rollImplicits = (base: Base, random: Random) => base.implicits.map(line => roll(line, random));
// A base with a choice of granted skills gives each item one of them.
export const rollGrant = (base: Base, random: Random) => base.grants && Math.floor(random() * base.grants.length);

// A kept item carries a copy of its base from the build that made it. It takes the base of today, so
// what the data has learned since (a granted skill, say) shows on it too; its own rolls stay with it.
export function refreshed(bases: Base[], item: Item, random: Random = Math.random): Item {
  const lines = (base: Base) => base.implicits.filter(line => !line.startsWith('Grants Skill')).join();
  const base = bases.find(entry => entry.name === item.base.name && entry.cls === item.base.cls && lines(entry) === lines(item.base));
  if (base === undefined)
    return item;

  const implicitRolls = base.implicits.map((line) => {
    const at = item.base.implicits.indexOf(line);

    return at === -1 ? roll(line, random) : item.implicitRolls?.[at];
  });

  return { ...item, base, implicitRolls, grant: item.grant ?? rollGrant(base, random) };
}

// An implicit of the base as this very item has it.
export function implicitText(item: Item, index: number, text = item.base.implicits[index]!): string {
  const skill = item.grant === undefined ? undefined : item.base.grants?.[item.grant];
  // The skill line comes first; the translation is asked for by passing the Russian line.
  if (index === 0 && skill)
    return text === item.base.implicits[0] ? `Grants Skill: ${skill.en}` : `Дарует умение: ${skill.ru}`;

  const rolls = item.implicitRolls?.[index];
  let at = 0;

  return rolls ? text.replace(range, whole => String(rolls[at++] ?? whole)) : text;
}

export const pick = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)]!;
export const range = /\((-?\d+(?:\.\d+)?)[—–-](-?\d+(?:\.\d+)?)\)/gu;

export function roll(text: string, random: Random): number[] {
  return [...text.matchAll(range)].map(([, low, high]) => {
    const step = low!.includes('.') || high!.includes('.') ? 10 : 1;

    return (Math.floor(random() * (Math.round((Number(high) - Number(low)) * step) + 1)) + Math.round(Number(low) * step)) / step;
  });
}

// The line as the game shows it: rolled numbers, raised by matching catalyst quality.
// «(20-30)% increased Explicit Resistance Modifier magnitudes» makes every other modifier of that kind
// on the item stronger; the numbers of the game are cut to whole ones.
const amplifier = /increased Explicit (Resistance|Physical|Fire|Lightning|Cold|Chaos|Mana|Speed|Critical) Modifier magnitudes$/u;

export const amplifies = (text: string): string | undefined => amplifier.exec(text)?.[1]?.toLowerCase();

function magnitude(item: Item, mod: Mod): number {
  return item.mods.reduce((factor, other) => {
    const kind = other === mod || other.hidden ? undefined : amplifies(other.text);

    return kind !== undefined && mod.tags.includes(kind) ? factor * (1 + (other.rolls[0] ?? 0) / 100) : factor;
  }, 1);
}

export function modText(item: Item, mod: Mod, text = mod.text): string {
  let index = 0;
  const rolled = text.replace(range, () => String(mod.rolls[index++]));
  const catalysed = catalysts[item.catalyst]?.some(tag => mod.tags.includes(tag)) === true ? 1 + item.quality / 100 : 1;
  const factor = catalysed * magnitude(item, mod);
  if (factor === 1)
    return rolled;

  return rolled.replace(/\d+(?:\.\d+)?/gu, value => String(Math.floor(Number(value) * factor * 10 + 1e-6) / 10).replace(/\.\d$/u, end => value.includes('.') ? end : ''));
}

export function maxQuality(item: Item): number {
  const lines = [...item.base.implicits, ...item.mods.filter(mod => !mod.hidden).map(mod => mod.text)];

  // GGG 1.0.0: quality on the item itself is hard capped at 50%; external quality is not.
  const maximum = lines.flatMap(line => line.split('\n')).reduce((total, line) => total + Number(/^\+(\d+)% to Maximum Quality$/u.exec(line)?.[1] ?? 0), 20);

  return Math.min(50, maximum);
}

// Some amulets and rings change how many prefixes or suffixes they take («-1 Prefix Modifier allowed»).
// Changes to Allowed Modifier Count applies to the base limit of both Magic and Rare items.
// https://poe2db.tw/us/Keywords (1.0.1, checked 2027-01-01)
export function affixLimit(item: Pick<Item, 'base' | 'rarity'> & Partial<Pick<Item, 'sockets'>>, affix: Affix): number {
  const word = affix === 'p' ? 'Prefix' : 'Suffix';
  const change = item.base.implicits.join('\n').match(new RegExp(`[+-]\\d+(?= ${word} Modifiers? allowed)`, 'gu'))?.reduce((total, value) => total + Number(value), 0) ?? 0;

  const extra = affix === 's' && item.sockets?.includes("Serle's Triumph") ? 1 : 0;

  return item.rarity === 'rare' ? Math.max(0, 3 + change + extra) : item.rarity === 'magic' ? Math.max(0, 1 + change + extra) : 0;
}
export const room = (item: Item, affix: Affix) => item.mods.filter(mod => mod.affix === affix).length < affixLimit(item, affix);

// The 1.0.1 Astrid's Creativity rune allows one extra Crafted Modifier, with a limit of
// one rune per item: https://poe2db.tw/us/Rune and https://poe2db.tw/us/Keywords.
export const astridCreativity = "Astrid's Creativity";
export const craftedLimit = (item: Pick<Item, 'sockets'>): number => item.sockets.includes(astridCreativity) ? 2 : 1;

// Earlier versions stored the hybrid alloy by currency name. Normalize comparisons
// without rewriting a saved item or losing its original values, fracture or history.
export const modGroup = (mod: Mod): string => mod.group === 'Transcendent Alloy' ? (mod.text.includes('Cast Speed') ? 'IncreasedCastSpeed' : 'Strength') : mod.group;
// The published CoE 1.0.1.1 family matrix assigns all three attribute families
// to AlloyAttributeIncreasedLocalPhysicalDamageHybrid1, not just the first.
export const modGroups = (mod: Pick<Mod, 'group' | 'text'>): string[] => {
  const historicalOrCurrent = mod.group === 'Strength' || mod.group === 'Transcendent Alloy';
  if (historicalOrCurrent && mod.text.includes('to all Attributes') && mod.text.includes('Physical Damage'))
    return ['Strength', 'Dexterity', 'Intelligence'];

  return [mod.group === 'Transcendent Alloy' ? (mod.text.includes('Cast Speed') ? 'IncreasedCastSpeed' : 'Strength') : mod.group];
};

export function pool(data: CraftData, item: Item, affix?: Affix, minimum = 0, abyss = false): PoolMod[] {
  const taken = new Set(item.mods.flatMap(modGroups));

  return data.mods.filter(mod => (abyss || !mod.abyss) && mod.level <= item.level && mod.level >= minimum && !taken.has(mod.group)
    && (affix === undefined ? room(item, mod.affix) : mod.affix === affix)
    && (mod.spawn.find(([tag]) => item.base.tags.includes(tag))?.[1] ?? 0) > 0);
}

export const make = (mod: PoolMod, random: Random): Mod => ({ affix: mod.affix, group: mod.group, text: mod.text, ru: mod.ru, level: mod.level, tags: mod.tags, rolls: roll(mod.text, random) });

export function add(data: CraftData, item: Item, random: Random, minimum: number, affix?: Affix): boolean {
  const options = pool(data, item, undefined, minimum).filter(mod => affix === undefined || mod.affix === affix);
  if (options.length === 0)
    return false;

  item.mods.push(make(pickWeighted(data, item.base, options, random), random));

  return true;
}

export function remove(item: Item, random: Random, allowed: (mod: Mod) => boolean, lowest = false): Mod | undefined {
  const options = item.mods.filter(mod => !mod.fractured && allowed(mod));
  if (options.length === 0)
    return undefined;

  const found = lowest ? [...options].sort((a, b) => a.level - b.level)[0]! : pick(options, random);
  item.mods.splice(item.mods.indexOf(found), 1);

  return found;
}

// The omen of the pair that is switched on limits the action to prefixes or suffixes.
export function side(omens: string[], family: string, used: string[]): Affix | undefined {
  for (const [word, affix] of [['Sinistral', 'p'], ['Dextral', 's']] as const) {
    const name = `Omen of ${word} ${family}`;
    if (omens.includes(name)) {
      used.push(name);

      return affix;
    }
  }

  return undefined;
}
