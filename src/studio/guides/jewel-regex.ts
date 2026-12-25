import type { ClientLanguage } from '../crafting/trade.ts';

// Одна строка на все цвета: камни на продажу, а не под свой билд.
// Нужны два свойства, по одному из каждой группы. Списки не пересекаются, поэтому
// одно свойство само по себе камень не подсветит. Последняя группа отсекает кольца и амулеты.
// Куски короткие: поиск в игре вмещает 250 символов.
const terms = {
  EN: [
    'ed attack sp|ed cast sp|ed maximum en|na on k',
    'ge bonus|tal dam|k dam|ed spell dam|tile dam|e with bow|nd uni|cold dam|chaos dam|om mana',
    'jewel',
  ],
  RU: [
    'сти атаки|сти сотв|ние максимума эн|маны при уб',
    'к критическому ур|от стихий|а от атак|от чар|на снаряд|урона лук|уникальным|от холода|урона хаосом|из маны',
    'самоцвет',
  ],
};

export function jewelRegex(language: ClientLanguage): string {
  return terms[language].map(group => '"' + group + '"').join(' ');
}
