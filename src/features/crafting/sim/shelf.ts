// What the emulator offers on an item of this class. A shelf lists what fits; the rest is «hidden»: the
// search still finds it and says what it is for. The league's currency is always listed whole.
// Omens and bones live in the side column.
import type { CraftData } from './data.ts';
import type { Item } from './item.ts';

import { augmentEffect, jewellery } from './data.ts';
import { vialClasses } from './blood.ts';
import { forgeItems, rawBloodstone } from './forge.ts';
import { contractRefusal } from './craft-contracts.ts';
import { catalysts } from './item.ts';
import { boneRefusal, bones as boneKinds } from './bones.ts';
import { infusers, qualityCurrency } from './materials.ts';
import { socketLimit } from './gear.ts';
import { isCurrentAugment } from './current-augments.ts';
import { morphGroup, morphRule } from './morph.ts';
import { effectIn } from './unique.ts';
import { guaranteedEffect } from './guaranteed-families.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };

const qualityNames = [...Object.keys(qualityCurrency), ...Object.keys(infusers)];
const { orbs, orbsSingle: single } = consumables;

const socketKinds = [
  { name: morphGroup, kinds: [] },
  { name: 'Руны', kinds: ['Rune'] },
  { name: 'Ядра душ', kinds: ['SoulCore'] },
  { name: 'Идолы', kinds: ['Idol'] },
  { name: 'Другое', kinds: ['AbyssalEye', 'CongealedMist'] },
];
const belongs = (group: typeof socketKinds[number], entry: { name: string, kind: string }) => morphRule(entry.name) ? group.name === morphGroup : group.kinds.includes(entry.kind);
export const socketNames = socketKinds.map(group => group.name);

// «off» names what does not fit the item, with the reason.
export type Shelf = { name: string, list: string[], hidden?: string[], off?: Record<string, string>, blocked?: Record<string, { ru: string, en: string }> };

// Keeps what fits in the list and puts the rest aside, with the classes it is for.
function split(name: string, all: string[], classesOf: (entry: string) => string[], fitting: (entry: string) => boolean): Required<Omit<Shelf, 'blocked'>> {
  const hidden = all.filter(entry => !fitting(entry));

  return { name, list: all.filter(fitting), hidden, off: Object.fromEntries(hidden.map(entry => [entry, notFor(classesOf(entry))])) };
}

// Alloys are a currency of their own, not essences: they have their own tab.
const alloy = (name: string) => name.endsWith(' Alloy');

// The tiers of an essence stand side by side, the ones that have no tiers come after.
function essenceOrder(names: string[]): string[] {
  const family = (name: string) => name.replace(/^(?:Lesser|Greater|Perfect) /u, '');
  const tiers = ['Lesser ', '', 'Greater ', 'Perfect '];
  const tier = (name: string) => tiers.indexOf(name.slice(0, name.length - family(name).length));
  const rank = (name: string) => names.includes(`Lesser ${family(name)}`) ? 0 : 1;

  return [...names].sort((a, b) => rank(a) - rank(b) || family(a).localeCompare(family(b)) || tier(a) - tier(b));
}

// The league's currency in the order of the game's exchange, three in a row.
const league = consumables.league;
const notFor = (classes: string[]) => `Не для этой вещи, только: ${[...new Set(classes)].join('; ')}`;

const leagueClasses = (name: string) => forgeItems[name]?.classes ?? vialClasses[name] ?? [];
function leagueShelf(target: string): Shelf {
  const found = split('Кровь и железо', league, leagueClasses, name => leagueClasses(name).includes(target));

  return { ...found, off: { ...found.off, [rawBloodstone]: 'Только на самоцветы: их в мастерской пока нет' } };
}

// A Flux turns one elemental resistance into another, so it needs a base that can roll them.
function resists(data: CraftData, target: string): boolean {
  const tags = new Set(data.bases.filter(base => base.cls === target).flatMap(base => base.tags));

  return data.mods.some(mod => /(?:Fire|Cold|Lightning) Resistance/u.test(mod.text) && (mod.spawn.find(([tag]) => tags.has(tag))?.[1] ?? 0) > 0);
}

const allOrbs = [...orbs.flatMap(orb => [orb, `Greater ${orb}`, `Perfect ${orb}`]), ...single, ...Object.keys(consumables.flux)];

function orbShelf(data: CraftData, target: string): Shelf {
  const found = split('Сферы', allOrbs, () => [], name => !name.endsWith(' Flux') || resists(data, target));

  return { ...found, off: Object.fromEntries(found.hidden.map(name => [name, 'Только там, где бывают сопротивления'])) };
}

// A unique takes far less: the rest is not shown at all, and a corrupted one takes only augments.
const uniqueOrbs = ['Divine Orb', 'Vaal Orb'];
function forUnique(shelves: Shelf[], data: CraftData, item: Item): Shelf[] {
  const augments = new Map(data.augments.map(entry => [entry.name, entry]));

  return shelves.map(({ name, list }) => {
    if (name === 'Сферы')
      return { name, list: list.filter(entry => !item.corrupted && uniqueOrbs.includes(entry)) };

    if (name === 'Качество')
      return { name, list: item.corrupted ? [] : list };

    if (name === morphGroup) {
      const group = socketKinds.find(entry => entry.name === morphGroup)!;
      const all = data.augments.filter(entry => isCurrentAugment(entry) && belongs(group, entry)).map(entry => entry.name);

      return split(name, all, entry => augments.get(entry)!.effects.map(effect => effect.on), entry => item.sockets.length > 0 && Boolean(effectIn(item, augments.get(entry))));
    }

    if (socketNames.includes(name))
      return { name, list: data.augments.filter(entry => isCurrentAugment(entry) && item.sockets.length > 0 && effectIn(item, augments.get(entry.name))).map(entry => entry.name).filter(entry => belongs(socketKinds.find(group => group.name === name)!, augments.get(entry)!)) };

    return { name, list: [] };
  });
}

export function shelf(data: CraftData, target: string, item?: Item, omens: readonly string[] = []): Shelf[] {
  const found = classShelf(data, target);

  if (item === null || item === undefined) return found;

  const shelves = item.rarity === 'unique' ? forUnique(found, data, item) : found;

  return shelves.map(entry => {
    if (entry.name !== 'Сферы' && entry.name !== 'Сплавы' && entry.name !== 'Эссенции') return entry;

    const blocked = Object.fromEntries(entry.list.flatMap(name => {
      const reason = contractRefusal(data, item, name, omens);

      return reason ? [[name, reason]] : [];
    }));

    return { ...entry, blocked };
  });
}

function classShelf(data: CraftData, target: string): Shelf[] {
  const essences = new Map(data.essences.map(entry => [entry.name, entry]));
  const augments = new Map(data.augments.map(entry => [entry.name, entry]));
  // Each kind of socketable has its own group; plain runes open theirs.
  const socketables = data.augments.filter(isCurrentAugment).sort((a, b) => Number(!a.name.endsWith(' Rune')) - Number(!b.name.endsWith(' Rune')));
  const quality = { ...Object.fromEntries(Object.keys(catalysts).map(name => [name, jewellery])), ...qualityCurrency, ...infusers };

  const essenceShelf = (title: string, names: string[]) => split(title, names, name => essences.get(name)!.effects.map(effect => effect.on), name => guaranteedEffect(essences.get(name)!, target) !== undefined);

  return [
    orbShelf(data, target),
    essenceShelf('Эссенции', essenceOrder([...essences.keys()].filter(name => !alloy(name)))),
    essenceShelf('Сплавы', [...essences.keys()].filter(alloy).sort()),
    leagueShelf(target),
    split('Качество', [...Object.keys(catalysts), ...qualityNames], name => quality[name]!, name => quality[name]!.includes(target)),
    ...socketKinds.map((group) => {
      const result = split(group.name, socketables.filter(entry => belongs(group, entry)).map(entry => entry.name), name => augments.get(name)!.effects.map(effect => effect.on), name => socketLimit(target) > 0 && Boolean(augmentEffect(augments.get(name)!, target)));
      if (group.name === morphGroup && socketLimit(target) === 0)
        for (const name of result.hidden)
          result.off[name] = 'У этой базы нет гнёзд усилителей.';

      return result;
    }),
  ];
}

export function boneShelf(target: string, item?: Item, omens: readonly string[] = [], data?: CraftData): Required<Omit<Shelf, 'blocked'>> {
  if (item?.rarity === 'unique')
    return { name: 'Кости', list: [], hidden: [], off: {} };

  const ages = ['Gnawed', 'Preserved', 'Ancient'];
  const kindOf = (name: string) => name.split(' ')[1]!;

  const result = split('Кости', Object.keys(boneKinds).flatMap(kind => ages.map(age => `${age} ${kind}`)), name => boneKinds[kindOf(name)]!, name => boneKinds[kindOf(name)]!.includes(target));

  if (item)
    for (const name of result.list) {
      const reason = boneRefusal(item, name, omens, data);
      if (reason)
        result.off[name] = reason;
    }

  return result;
}
