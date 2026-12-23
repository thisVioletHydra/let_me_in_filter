import { price } from './materials.ts';

import bases from '../../data/magic-bases.json' with { type: 'json' };

const quotes = [
  { name: 'Attuned Wand', before: [2, 3, 3], after: [5, 9, 10], counts: [107, 87] },
  { name: 'Siphoning Wand', before: [2, 3, 3], after: [5, 5, 5], counts: [120, 82] },
  { name: 'Chiming Staff', before: [1, 1, 1], after: [1, 1, 1], counts: [396, 673] },
];

export const essenceCrafts = quotes.map(quote => {
  const base = bases.find(item => item.base === quote.name);

  if (base === undefined) throw new Error(quote.name);

  const staff = base.kind === 'staff';
  const essence = staff ? 'Greater Essence of Alacrity' : 'Greater Essence of Sorcery';
  const cost = price(essence) * 27.57;
  const input = staff
    ? { EN: '+5 to Level of all Lightning Spell Skills', RU: '+5 к уровню всех умений чар молнии' }
    : { EN: '+3 to Level of all Spell Skills', RU: '+3 к уровню всех умений чар' };
  const added = staff
    ? { EN: '34–37% increased Cast Speed', RU: '34–37% повышение скорости сотворения чар' }
    : { EN: '42–46% more Spell Damage', RU: 'На 42–46% больше урона от чар' };
  const search = {
    ...base,
    stat: staff ? '1545858329' : base.stat,
    min: staff ? 5 : base.min,
    finishStat: staff ? '2891184298' : '586295982',
    finishMin: staff ? 34 : 42,
    blood: 0,
  };

  return { ...quote, search, essence, input, added, cost, delta: quote.after[0] - quote.before[0] - cost };
});
