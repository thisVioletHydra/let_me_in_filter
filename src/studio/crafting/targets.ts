const life = {
  essence: 'Greater Essence of the Body',
  finishStat: '3299347043',
  finishMin: 100,
  added: { EN: '+100–119 to maximum Life', RU: '+100–119 к максимуму здоровья' },
};

export const targets = [
  {
    ...life,
    kind: 'amulet',
    label: 'Амулет',
    base: 'Solar Amulet',
    ru: 'Солнечный амулет',
    level: 80,
    stat: '1202301673',
    min: 3,
    input: { EN: '+3 to Level of all Projectile Skills', RU: '+3 к уровню всех умений снарядов' },
    note: 'Сравни одинаковые значения духа на амулете. Исключи лоты с дополнительным духом или дорогим зачарованием.',
    history: 'Цены обеих стадий не проверены.',
  },
  {
    ...life,
    kind: 'gloves',
    label: 'Перчатки',
    base: 'Spiral Wraps',
    ru: 'Витые обмотки',
    level: 80,
    stat: '681332047',
    min: 16,
    input: { EN: '16% increased Attack Speed', RU: '16% повышение скорости атаки' },
    note: 'Проверь цену синей пары отдельно. Дополнительный урон к атакам на редкой паре может объяснить всю наценку.',
    history: 'Только одна синяя пара за 1 Div. Цена редкой пары неизвестна.',
  },
  {
    kind: 'ring',
    label: 'Кольцо',
    base: 'Gold Ring',
    ru: 'Золотое кольцо',
    level: 80,
    stat: '3917489142',
    min: 15,
    finishStat: '2923486259',
    finishMin: 16,
    essence: 'Greater Essence of Ruin',
    input: { EN: '15% increased Rarity of Items found', RU: '15% повышение редкости найденных предметов' },
    added: { EN: '+16–19% to Chaos Resistance', RU: '+16–19% к сопротивлению хаосу' },
    note: 'Нужно минимум 15% в явных свойствах кольца. Собственное свойство в эти 15% не входит. Пропусти кольцо с сопротивлением хаосу.',
    history: 'Синие от 1 Chaos. Цена редкого кольца не проверена.',
  },
  {
    ...life,
    kind: 'boots',
    label: 'Ботинки',
    base: 'Blacksteel Sabatons',
    ru: 'Сабатоны из чёрной стали',
    level: 82,
    stat: '2250533757',
    min: 35,
    input: { EN: '35% increased Movement Speed', RU: '35% повышение скорости передвижения' },
    note: 'Сравни пары с тем же числом гнёзд. Пропускай дорогие лоты с модом крови, его здесь не будет.',
    history: 'Синие от 10 Chaos. Цена редкой пары без крови не проверена.',
  },
];

export function margin(before: number, cost: number, after: number) {
  if (![before, cost, after].every(value => Number.isFinite(value) && value > 0)) return null;

  return Math.round((after - before - cost) * 1e6) / 1e6;
}
