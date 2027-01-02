const pair = (family: string) => [{ name: `Omen of Sinistral ${family}`, mark: 'P' }, { name: `Omen of Dextral ${family}`, mark: 'S' }];
const single = (...families: string[]) => families.map(family => ({ name: `Omen of ${family}`, mark: '' }));
export const omenGroups = [
  { name: 'Exalted', list: [...pair('Exaltation'), ...single('Greater Exaltation', 'Catalysing Exaltation')] },
  { name: 'Chaos', list: [...pair('Erasure'), ...single('Whittling')] },
  { name: 'Annulment', list: [...pair('Annulment'), ...single('Light')] },
  { name: 'Essence', list: pair('Crystallisation') },
  { name: 'Divine', list: single('Sanctification', 'the Blessed') },
  { name: 'Abyss', list: [...pair('Necromancy'), ...single('Abyssal Echoes')] },
];
