// What the emulator offers to use on an item of this class. Omens and bones live in the side column.
import { armours, casterWeapons, fits, jewellery, martial } from './data.ts';
import type { CraftData } from './data.ts';
import { catalysts } from './item.ts';

const qualityNames = ['Blacksmith\'s Whetstone', 'Arcanist\'s Etcher', 'Armourer\'s Scrap', 'Vaal Catalysing Infuser', 'Vaal Blacksmith\'s Infuser', 'Vaal Armourer\'s Infuser', 'Vaal Arcanist\'s Infuser'];
const orbs = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Exalted Orb', 'Chaos Orb'];
const boneKinds: Record<string, string[]> = { Jawbone: [...martial, ...casterWeapons, 'Quiver'], Rib: armours, Collarbone: [...jewellery, 'Belt'] };

export type Shelf = { name: string, list: string[] };

export function shelf(data: CraftData, target: string): Shelf[] {
  const suits = (entry: { name: string, effects: { on: string }[] }) => entry.effects.some(effect => fits(effect.on, target));
  // Plain runes first, the rest of the socketables after them.
  const runes = data.augments.filter(suits).map(entry => entry.name).sort((a, b) => Number(!a.endsWith(' Rune')) - Number(!b.endsWith(' Rune')));

  return [
    { name: 'Сферы', list: [...orbs.flatMap(orb => [orb, `Greater ${orb}`, `Perfect ${orb}`]), 'Orb of Alchemy', 'Orb of Annulment', 'Divine Orb', 'Fracturing Orb', 'Orb of Chance', 'Vaal Orb', 'Artificer\'s Orb', 'Mirror of Kalandra', 'Blazing Flux', 'Chilling Flux', 'Crackling Flux'] },
    { name: 'Эссенции', list: data.essences.filter(suits).map(entry => entry.name) },
    { name: 'Качество', list: [...Object.keys(catalysts), ...qualityNames] },
    { name: 'Руны', list: runes },
  ];
}

export function bonesFor(target: string): string[] {
  return Object.entries(boneKinds).filter(([, classes]) => classes.includes(target)).flatMap(([kind]) => ['Gnawed', 'Preserved', 'Ancient'].map(age => `${age} ${kind}`));
}
