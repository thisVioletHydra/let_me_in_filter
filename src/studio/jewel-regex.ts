import type { ClientLanguage } from './crafting/trade.ts';

// Куски строк свойств из карточек «Берём». Короткие, потому что поиск в игре вмещает 250 символов.
const prefixes = {
  EN: ['k dam', 'ee dam', 'bal ph', 'fire dam', 'tile dam', 'nd uni', 'e with bow', 'quiv', 'spell dam', 'inions deal', 'ed maximum en', 'cold dam'],
  RU: ['а от атак', 'на в бли', 'ьного физ', 'от огня', 'на снаряд', 'уникальным', 'урона лук', 'колчан', 'от чар', 'ки имеют.+ие урона', 'ние максимума эн', 'от холода'],
};

const suffixes = {
  EN: ['ge bonus', 'rage on m', 'ed attack sp', 'ed cast sp', 'and cast', 'vement sp', 'mum fire r', 'mum cold r'],
  RU: ['к критическому ур', 'при нанес', 'сти атаки', 'сти сотв', 'сти передв', 'ому сопротивлению [ох]'],
};

export function jewelRegex(language: ClientLanguage): { pair: string, suffix: string } {
  const prefix = prefixes[language].join('|');
  const suffix = suffixes[language].join('|');

  return {
    pair: '"' + prefix + '" "' + suffix + '"',
    suffix: '"' + suffix + '"',
  };
}
