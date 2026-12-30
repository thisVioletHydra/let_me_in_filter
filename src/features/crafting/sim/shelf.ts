// What the emulator offers to use on an item of this class. Omens and bones live in the side column.
import { armours, augmentEffect, casterWeapons, fits, jewellery, martial } from './data.ts';
import type { CraftData } from './data.ts';
import { vialsFor } from './blood.ts';
import { forgeFor } from './forge.ts';
import { catalysts } from './item.ts';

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

// «off» names what stays on the shelf dimmed, with the reason.
export type Shelf = { name: string, list: string[], off?: Record<string, string> };

export function shelf(data: CraftData, target: string): Shelf[] {
  const suits = (entry: { name: string, effects: { on: string }[] }) => entry.effects.some(effect => fits(effect.on, target));
  // Each kind of socketable has its own group; plain runes open theirs.
  const socketables = data.augments.filter(entry => augmentEffect(entry, target)).sort((a, b) => Number(!a.name.endsWith(' Rune')) - Number(!b.name.endsWith(' Rune')));
  const kinds = socketKinds.map(group => ({ name: group.name, list: socketables.filter(entry => group.kinds.includes(entry.kind)).map(entry => entry.name) }));

  const all = [
    { name: 'Сферы', list: [...orbs.flatMap(orb => [orb, `Greater ${orb}`, `Perfect ${orb}`]), 'Orb of Alchemy', 'Orb of Annulment', 'Divine Orb', 'Fracturing Orb', 'Vaal Orb', 'Mirror of Kalandra', 'Blazing Flux', 'Chilling Flux', 'Crackling Flux'] },
    // Every essence stays in sight: the ones for other equipment go last, dimmed, and say what they are for.
    { name: 'Эссенции', list: [...data.essences].sort((a, b) => Number(!suits(a)) - Number(!suits(b))).map(entry => entry.name), off: Object.fromEntries(data.essences.filter(entry => !suits(entry)).map(entry => [entry.name, `Не для этой вещи, только: ${[...new Set(entry.effects.map(effect => effect.on))].join('; ')}`])) },
    { name: 'Кровь и железо', list: [...forgeFor(target), ...vialsFor(target)] },
    { name: 'Качество', list: [...Object.keys(catalysts), ...qualityNames], off: jewellery.includes(target) ? {} : Object.fromEntries(Object.keys(catalysts).map(name => [name, 'Не для этой вещи, только: Ring, Amulet'])) },
    ...kinds.filter(group => group.name === 'Руны' || group.list.length),
  ];

  return all.filter(group => group.name !== 'Кровь и железо' || group.list.length);
}

export function bonesFor(target: string): string[] {
  return Object.entries(boneKinds).filter(([, classes]) => classes.includes(target)).flatMap(([kind]) => ['Gnawed', 'Preserved', 'Ancient'].map(age => `${age} ${kind}`));
}
