// What the emulator offers on an item of this class. A shelf lists what fits; the rest is «hidden»: the
// search still finds it and says what it is for. The league's currency is always listed whole.
// Omens and bones live in the side column.
import { armours, augmentEffect, casterWeapons, fits, jewellery, martial } from './data.ts';
import type { CraftData } from './data.ts';
import { vialClasses } from './blood.ts';
import { forgeItems, rawBloodstone } from './forge.ts';
import { catalysts } from './item.ts';
import { infusers, qualityCurrency } from './materials.ts';

const qualityNames = ['Blacksmith\'s Whetstone', 'Arcanist\'s Etcher', 'Armourer\'s Scrap', 'Vaal Catalysing Infuser', 'Vaal Blacksmith\'s Infuser', 'Vaal Armourer\'s Infuser', 'Vaal Arcanist\'s Infuser'];
const orbs = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Exalted Orb', 'Chaos Orb'];
const boneKinds: Record<string, string[]> = { Jawbone: [...martial, ...casterWeapons, 'Quiver'], Rib: armours, Collarbone: [...jewellery, 'Belt'] };

const socketKinds = [
  { name: 'Руны', kinds: ['Rune'] },
  { name: 'Ядра душ', kinds: ['SoulCore'] },
  { name: 'Идолы', kinds: ['Idol'] },
  { name: 'Другое', kinds: ['AbyssalEye', 'CongealedMist'] },
];
export const socketNames = socketKinds.map(group => group.name);

// «off» names what does not fit the item, with the reason.
export type Shelf = { name: string, list: string[], hidden?: string[], off?: Record<string, string> };

// Keeps what fits in the list and puts the rest aside, with the classes it is for.
function split(name: string, all: string[], classesOf: (entry: string) => string[], fitting: (entry: string) => boolean): Required<Shelf> {
  const hidden = all.filter(entry => !fitting(entry));

  return { name, list: all.filter(fitting), hidden, off: Object.fromEntries(hidden.map(entry => [entry, notFor(classesOf(entry))])) };
}

// The tiers of an essence stand side by side, the ones that have no tiers and the alloys come after.
function essenceOrder(names: string[]): string[] {
  const family = (name: string) => name.replace(/^(?:Lesser|Greater|Perfect) /u, '');
  const tiers = ['Lesser ', '', 'Greater ', 'Perfect '];
  const tier = (name: string) => tiers.indexOf(name.slice(0, name.length - family(name).length));
  const rank = (name: string) => name.endsWith(' Alloy') ? 2 : names.includes(`Lesser ${family(name)}`) ? 0 : 1;

  return [...names].sort((a, b) => rank(a) - rank(b) || family(a).localeCompare(family(b)) || tier(a) - tier(b));
}

// The league's currency in the order of the game's exchange, three in a row.
const league = [
  'Sanguar Resin', 'Sanguar Thread', 'Sanguar Oil', 'Crimson Iron', 'Sanguine Iron', 'Sovereign Iron',
  'Scarlet Hide', 'Incurable Hide', 'Undying Hide', 'Vermilion Gold', 'Auric Gold', 'Eternal Gold',
  rawBloodstone, 'Bloodvial of Komaki', 'Bloodvial of Eldra', 'Bloodvial of Rithva', 'Bloodvial of Sevira',
];
const notFor = (classes: string[]) => `Не для этой вещи, только: ${[...new Set(classes)].join('; ')}`;

function leagueOff(target: string): Record<string, string> {
  return Object.fromEntries(league.flatMap((name) => {
    if (name === rawBloodstone)
      return [[name, 'Только на самоцветы: их в эмуляторе пока нет']];
    const classes = forgeItems[name]?.classes ?? vialClasses[name]!;

    return classes.includes(target) ? [] : [[name, notFor(classes)]];
  }));
}

export function shelf(data: CraftData, target: string): Shelf[] {
  const essences = new Map(data.essences.map(entry => [entry.name, entry]));
  const augments = new Map(data.augments.map(entry => [entry.name, entry]));
  // Each kind of socketable has its own group; plain runes open theirs.
  const socketables = [...data.augments].sort((a, b) => Number(!a.name.endsWith(' Rune')) - Number(!b.name.endsWith(' Rune')));
  const quality = { ...Object.fromEntries(Object.keys(catalysts).map(name => [name, jewellery])), ...qualityCurrency, ...infusers };

  return [
    { name: 'Сферы', list: [...orbs.flatMap(orb => [orb, `Greater ${orb}`, `Perfect ${orb}`]), 'Orb of Alchemy', 'Orb of Annulment', 'Divine Orb', 'Fracturing Orb', 'Vaal Orb', 'Mirror of Kalandra', 'Blazing Flux', 'Chilling Flux', 'Crackling Flux'] },
    split('Эссенции', essenceOrder([...essences.keys()]), name => essences.get(name)!.effects.map(effect => effect.on), name => essences.get(name)!.effects.some(effect => fits(effect.on, target))),
    { name: 'Кровь и железо', list: league, off: leagueOff(target) },
    split('Качество', [...Object.keys(catalysts), ...qualityNames], name => quality[name]!, name => quality[name]!.includes(target)),
    ...socketKinds.map(group => split(group.name, socketables.filter(entry => group.kinds.includes(entry.kind)).map(entry => entry.name), name => augments.get(name)!.effects.map(effect => effect.on), name => Boolean(augmentEffect(augments.get(name)!, target)))),
  ];
}

export function boneShelf(target: string): Required<Shelf> {
  const ages = ['Gnawed', 'Preserved', 'Ancient'];
  const kindOf = (name: string) => name.split(' ')[1]!;

  return split('Кости', Object.keys(boneKinds).flatMap(kind => ages.map(age => `${age} ${kind}`)), name => boneKinds[kindOf(name)]!, name => boneKinds[kindOf(name)]!.includes(target));
}
