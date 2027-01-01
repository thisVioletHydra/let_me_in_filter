import type { ClientLanguage } from '#features/craft-bases/trade.ts';

export type JewelRegexPreset = 'price-check' | 'pair' | 'combinations' | 'minion';

// Поиск построчный, регистронезависимый, до 250 символов. Якоря исключают
// миньонские моды из обычных; в RU бонус критического урона приспешников
// отличается окончанием строки. Сам предмет не исключаем из-за лишнего мода.
const terms = {
  'price-check': {
    EN: [
      '^(1[4-8]% inc.*(critical damage bonus$|maximum en)|1[0-2]% increased .*dam|4% inc.*(attack|cast) sp|2% inc.*movement sp|[56]% inc.*quiver|5% inc.*cooldown recovery|15% faster start of en|recover 2%|gain 1 rage|\\+1% to max)',
      'jewel',
    ],
    RU: [
      '^(1[4-8]% увел.*(бонуса к критическому урону$|максимума эн)|1[0-2]% увел.*(урона|глоб.*физ)|4% повыш.*скорости (атак|сотв)|2% повыш.*передв|[56]% увел.*колч|5% повыш.*перез.*умен|15% ускорение начала|восст.* 2%|дарует 1 свир|\\+1% к макс)',
      'самоцвет',
    ],
  },
  // Обычный редкий самоцвет имеет до двух префиксов и двух суффиксов.
  // Ищем полезное свойство из каждой группы без ограничения по роллу.
  combinations: {
    EN: [
      '^\\d+% inc.*( damage$|damage with|maximum en|equipped quiver)|^damage penetrates|^triggered spells',
      '^\\d+% inc.*(critical damage bonus$|attack sp|cast sp|movement sp|cooldown rec)|^recover .*%|^\\+1% to max|^gain 1 rage|^6% of damage',
      'jewel',
    ],
    RU: [
      '^\\d+% увел.*(урона |глобального физ|максимума эн|колчана)|^урон пробивает|^срабатывающ',
      '^\\d+% (увел.*критическому урону$|повышение скорости (атаки|сотв|передв|перезар))|^восст.*%|^\\+1% к максим|^дарует 1 свир|^6% от получаемого урона',
      'самоцвет',
    ],
  },
  pair: {
    EN: [
      '^\\d+% increased (attack sp|cast sp|maximum en)|^recover \\d+% of maximum mana on k',
      '^\\d+% (increased ((critical|elemental|attack|spell|projectile|cold|chaos) dam|damage with (bows|hits against rare))|of damage is taken from m)',
      'jewel',
    ],
    RU: [
      '^\\d+% (повышение скорости (атаки|сотв)|увеличение максимума эн)|^восст.*% маны при уб',
      '^\\d+% (увеличение (бонуса к критическому урону$|урона (от (стихий|атак|чар|ударов по редк|холода)|снаряд|лукам|хаос))|от получаемого урона .*из маны)',
      'самоцвет',
    ],
  },
  minion: {
    EN: [
      '^minions (deal|have).*% increased (damage$|maximum life$)',
      '^minions have .*% increased (attack and cast speed|critical damage bonus)',
      'jewel',
    ],
    RU: [
      '^приспешники имеют .*% увеличение (урона$|максимума здоровья)',
      '^приспешники имеют .*% повышение скорости атаки и сотворения чар|урону приспешников$',
      'самоцвет',
    ],
  },
} satisfies Record<JewelRegexPreset, Record<ClientLanguage, string[]>>;

export function jewelRegex(language: ClientLanguage, preset: JewelRegexPreset = 'pair'): string {
  return terms[preset][language].map(group => '"' + group + '"').join(' ');
}
