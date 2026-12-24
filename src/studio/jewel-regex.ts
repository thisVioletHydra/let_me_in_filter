import type { ClientLanguage } from './crafting/trade.ts';

// Узкий отбор: скорость атаки или чар плюс второе свойство того же билда.
// Последняя группа оставляет только самоцветы, чтобы не светились кольца и амулеты.
// Все куски короткие, потому что поиск в игре вмещает 250 символов.
const terms = {
  EN: {
    attack: ['ed attack sp', 'ge bonus|k dam|tile dam|e with bow|nd uni'],
    spell: ['ed cast sp', 'ge bonus|ed spell dam|cold dam|chaos dam|ed maximum en'],
    jewel: 'jewel',
  },
  RU: {
    attack: ['сти атаки', 'к критическому ур|а от атак|на снаряд|урона лук|уникальным'],
    spell: ['сти сотв', 'к критическому ур|от чар|от холода|урона хаосом|ние максимума эн'],
    jewel: 'самоцвет',
  },
};

export function jewelRegex(language: ClientLanguage): { attack: string, spell: string } {
  const { attack, spell, jewel } = terms[language];
  const query = (groups: string[]) => [...groups, jewel].map(group => '"' + group + '"').join(' ');

  return {
    attack: query(attack),
    spell: query(spell),
  };
}
