// Латиница для букв от «а» до «я» по порядку, отдельно «ё».
const latin = 'a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sch . y . e yu ya'.split(' ');

function letter(char: string): string {
  if (char === 'ё')
    return 'e';

  const found = latin[char.charCodeAt(0) - 'а'.charCodeAt(0)];
  if (found === undefined)
    return char;

  return found === '.' ? '' : found;
}

// Разделы и подразделы называются в адресе по-английски. У нового раздела добавь имя сюда.
const english: Record<string, string> = {
  'Новости': 'news',
  'Секреты PoE': 'secrets',
  'Стоимость билда': 'build-cost',
  'Главная': 'home',
  'Все предметы': 'all-items',
  'Избранное': 'favorites',
  'Недавние': 'recent',
  'Уникальные': 'uniques',
  'Алмазные самоцветы': 'diamond-jewels',
  'Лишние дырки': 'extra-sockets',
  'Таблички': 'tablets',
  'Камни умений': 'skill-gems',
  'Смазка амулетов': 'anoints',
  'Уровни карт': 'map-levels',
  'Путевые камни': 'waystones',
  'Награды кампании': 'campaign-rewards',
  'Кольцо Кулемака': 'kulemak-ring',
  'Алмаз суверена': 'sovereign-diamond',
  'Стратегии фарма': 'farm',
  'Крафт': 'crafting',
  'Получить 100 лвл': 'level-100',
  'Метрики': 'metrics',
  'Правила крафта': 'crafting-rules',
  'Экипировка': 'chance',
  'Карты и ключи': 'maps-and-keys',
  'Валюта': 'currency',
  'Материалы': 'materials',
  'Камни': 'gems',
  'Механики и награды': 'mechanics',
  'Прочее': 'other',
  'Скрытие': 'hidden',
  'Реликвии и Барья': 'relics-and-barya',
  'Начертанные Ультиматумы': 'inscribed-ultimatums',
  'Таблички предтеч': 'precursor-tablets',
  'Дары чрева': 'womb-gifts',
  'Фрагменты': 'fragments',
  'Соцветие': 'efflorescence',
  'Предзнаменование': 'omen',
  'Предзнаменования': 'omens',
  'Сферы крафта': 'crafting-orbs',
  'Обмен и редкости': 'exchange',
  'Качество': 'quality',
  'Гнёзда и самоцветы': 'sockets-and-jewels',
  'Ваал и жертвоприношения': 'vaal',
  'Осколки валюты': 'shards',
  'Ключи': 'keys',
  'Бездна': 'abyss',
  'Неогранённые камни': 'uncut-gems',
  'Камни духа': 'spirit-gems',
  'Камни поддержки': 'support-gems',
  'Камни наследия': 'lineage-gems',
  'Эссенции': 'essences',
  'Ядра душ': 'soul-cores',
  'Идолы': 'idols',
  'Руны': 'runes',
  'Ритуал и знамения': 'ritual',
  'Экспедиция': 'expedition',
  'Делириум': 'delirium',
  'Разлом и катализаторы': 'breach',
  'Верисий и сплавы': 'verisium',
  'Лиговая ковка': 'forgemarks',
};

export function slug(text: string): string {
  return english[text] ?? transliterate(text);
}

// Названия вне списка пишутся латиницей, чтобы ссылка не превращалась в %D0%9C… при пересылке.
// Так выглядели и все прежние адреса разделов: уже разосланные ссылки открываются по-прежнему.
function transliterate(text: string): string {
  return [...text.toLowerCase()].map(letter).join('')
    .replace(/['’]/gu, '')
    .replace(/[^a-z0-9_]+/gu, '-')
    .replace(/^-|-$/gu, '');
}

// Находит название по слагу. Старые ссылки с самим названием тоже открываются.
export function unslug(value: string, names: Iterable<string>): string {
  const list = [...names];

  return list.find(name => name === value) ?? list.find(name => slug(name) === value) ?? list.find(name => transliterate(name) === value) ?? value;
}
