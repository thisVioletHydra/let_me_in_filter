import type { BaseType } from '../../@types/itemfilter';

const library: Map<string, BaseType> = new Map(
  [
    ['chaos', 'Chaos Orb'],
    ['transmute', 'Orb of Transmutation'],
    ['artificers', 'Artificer\'s Orb'],
    ['whetstone', 'Blacksmith\'s Whetstone'],
    ['scrap', 'Armourer\'s Scrap'],
    ['divine', 'Divine Orb'],
    ['bauble', 'Glassblower\'s Bauble'],
    ['etcher', 'Arcanist\'s Etcher'],
    ['annul', 'Orb of Annulment'],
    ['aug', 'Orb of Augmentation'],
    ['exalted', 'Exalted Orb'],
    ['gcp', 'Gemcutter\'s Prism'],
    ['alch', 'Orb of Alchemy'],
    ['vaal', 'Vaal Orb'],
    ['regal', 'Regal Orb'],
    ['chance', 'Orb of Chance'],
  ],
);

export function translateMe(KEY: string): BaseType | undefined {
  if (library.has(KEY)) {
    return library.get(KEY) as BaseType;
  }

  return undefined;
}
