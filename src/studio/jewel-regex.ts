import type { ClientLanguage } from './crafting/trade.ts';

// Узкий отбор: скорость атаки или чар плюс второе свойство того же билда.
// Третья строка без скорости: пары из ходовых свойств топов на poe.ninja. Списки в её
// группах не пересекаются, поэтому одно свойство само по себе камень не подсветит.
// Последняя группа оставляет только самоцветы, чтобы не светились кольца и амулеты.
// Все куски короткие, потому что поиск в игре вмещает 250 символов.
const terms = {
  EN: {
    attack: ['ed attack sp', 'ge bonus|k dam|tile dam|e with bow|nd uni|tal dam|ed maximum en|na on k'],
    spell: ['ed cast sp', 'ge bonus|ed spell dam|cold dam|chaos dam|ed maximum en|tal dam|na on k|om mana'],
    meta: ['ed maximum en|na on k|tal dam', 'ge bonus|om mana'],
    jewel: 'jewel',
  },
  RU: {
    attack: ['сти атаки', 'к критическому ур|а от атак|на снаряд|урона лук|уникальным|от стихий|ние максимума эн|маны при уб'],
    spell: ['сти сотв', 'к критическому ур|от чар|от холода|урона хаосом|ние максимума эн|от стихий|маны при уб|из маны'],
    meta: ['ние максимума эн|маны при уб|от стихий', 'к критическому ур|из маны'],
    jewel: 'самоцвет',
  },
};

export function jewelRegex(language: ClientLanguage): { attack: string, spell: string, meta: string } {
  const { attack, spell, meta, jewel } = terms[language];
  const query = (groups: string[]) => [...groups, jewel].map(group => '"' + group + '"').join(' ');

  return {
    attack: query(attack),
    spell: query(spell),
    meta: query(meta),
  };
}
