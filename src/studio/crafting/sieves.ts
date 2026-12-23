export type Sieve = {
  goal: string
  junk: string
  badge: string
  cards: { kind: 'keep' | 'sell' | 'trash', title: string, why: string, mods: string[][] }[]
};

// [EN, RU, пометка]. Свойства сверены с таблицами PoE2DB.
export const sieves: Record<string, Sieve> = {
  'white': {
    goal: '+3 ко всем чарам, +4 к одной стихии или от 42% урона чар',
    junk: 'ненужный суффикс',
    badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём: уровни', why: 'Есть уровни и что заменить.', mods: [
        ['+3 to Level of all Spell Skills', '+3 к уровню всех умений чар', 'good'],
        ['+80 to maximum Mana', '+80 к максимуму маны', ''],
        ['23% increased Cast Speed', '23% повышение скорости сотворения чар', ''],
        ['+22 to Intelligence', '+22 к интеллекту', 'swap'],
      ] },
      { kind: 'keep', title: 'Берём: урон', why: 'Урон сильный и есть что заменить.', mods: [
        ['47% more Spell Damage', 'На 47% больше урона от чар', 'good'],
        ['+80 to maximum Mana', '+80 к максимуму маны', ''],
        ['50% increased Critical Hit Chance for Spells', '50% повышение шанса критического удара для чар', ''],
        ['35% increased Mana Regeneration Rate', '35% повышение скорости регенерации маны', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка: слабый', why: 'Ни уровней, ни урона.', mods: [
        ['+1 to Level of all Cold Spell Skills', '+1 к уровню всех умений чар холода', 'bad'],
        ['24% more Spell Damage', 'На 24% больше урона от чар', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
        ['Gain 25 Life per enemy killed', '+25 здоровья за убийство врага', ''],
      ] },
      { kind: 'sell', title: 'Продать: нечего менять', why: 'Оба суффикса полезные, жалко.', mods: [
        ['+4 to Level of all Fire Spell Skills', '+4 к уровню всех умений чар огня', 'good'],
        ['+80 to maximum Mana', '+80 к максимуму маны', ''],
        ['23% increased Cast Speed', '23% повышение скорости сотворения чар', 'keep'],
        ['50% increased Critical Hit Chance for Spells', '50% повышение шанса критического удара для чар', 'keep'],
      ] },
    ],
  },
  'wand': {
    goal: '+3 ко всем чарам',
    junk: 'ненужный суффикс',
    badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Ровно то, что нужно.', mods: [
        ['+3 to Level of all Spell Skills', '+3 к уровню всех умений чар', 'good'],
        ['+22 to Intelligence', '+22 к интеллекту', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Уровней мало.', mods: [
        ['+2 to Level of all Spell Skills', '+2 к уровню всех умений чар', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
      { kind: 'sell', title: 'Мимо рецепта: оценить', why: 'Скорость уже есть.', mods: [
        ['+3 to Level of all Spell Skills', '+3 к уровню всех умений чар', 'good'],
        ['23% increased Cast Speed', '23% повышение скорости сотворения чар', 'keep'],
      ] },
    ],
  },
  'physWand': {
    goal: '+4 к физическим чарам', junk: 'ненужный суффикс', badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Ровно то, что нужно.', mods: [
        ['+4 to Level of all Physical Spell Skills', '+4 к уровню всех умений физических чар', 'good'],
        ['+22 to Intelligence', '+22 к интеллекту', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Уровней мало.', mods: [
        ['+2 to Level of all Physical Spell Skills', '+2 к уровню всех умений физических чар', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
      { kind: 'sell', title: 'Мимо рецепта: оценить', why: 'Скорость уже есть.', mods: [
        ['+4 to Level of all Physical Spell Skills', '+4 к уровню всех умений физических чар', 'good'],
        ['23% increased Cast Speed', '23% повышение скорости сотворения чар', 'keep'],
      ] },
    ],
  },
  'dagger': {
    goal: '28% скорости атаки',
    junk: 'дешёвый префикс',
    badge: 'сгорит',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Префикс не жалко.', mods: [
        ['28% increased Attack Speed', '28% повышение скорости атаки', 'good'],
        ['+120 to Accuracy Rating', '+120 к меткости', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Скорость слабая.', mods: [
        ['13% increased Attack Speed', '13% повышение скорости атаки', 'bad'],
        ['+120 to Accuracy Rating', '+120 к меткости', ''],
      ] },
      { kind: 'sell', title: 'Не трогать: продать', why: 'Дорогой префикс сгорит.', mods: [
        ['28% increased Attack Speed', '28% повышение скорости атаки', 'good'],
        ['172% increased Physical Damage', '172% увеличение физического урона', 'keep'],
      ] },
    ],
  },
  'bow': {
    goal: 'от 17% скорости атаки',
    junk: 'дешёвый префикс',
    badge: 'сгорит',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Префикс не жалко.', mods: [
        ['18% increased Attack Speed', '18% повышение скорости атаки', 'good'],
        ['+120 to Accuracy Rating', '+120 к меткости', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Скорость слабая.', mods: [
        ['9% increased Attack Speed', '9% повышение скорости атаки', 'bad'],
        ['+120 to Accuracy Rating', '+120 к меткости', ''],
      ] },
      { kind: 'sell', title: 'Не трогать: продать', why: 'От 160% физы дороже без крафта.', mods: [
        ['18% increased Attack Speed', '18% повышение скорости атаки', 'good'],
        ['172% increased Physical Damage', '172% увеличение физического урона', 'keep'],
      ] },
    ],
  },
  'boots': {
    goal: '35% скорости передвижения',
    junk: 'ненужный суффикс',
    badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Суффикс не жалко.', mods: [
        ['35% increased Movement Speed', '35% повышение скорости передвижения', 'good'],
        ['38% reduced Chill Duration on you', '38% уменьшение длительности охлаждения на вас', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Скорости мало.', mods: [
        ['20% increased Movement Speed', '20% повышение скорости передвижения', 'bad'],
        ['38% reduced Chill Duration on you', '38% уменьшение длительности охлаждения на вас', ''],
      ] },
      { kind: 'sell', title: 'Сначала оценить', why: 'Суффикс дорогой.', mods: [
        ['35% increased Movement Speed', '35% повышение скорости передвижения', 'good'],
        ['+43% to Fire Resistance', '+43% к сопротивлению огню', 'keep'],
      ] },
    ],
  },
  'whiteBoots': {
    goal: 'префикс без скорости, лучше с жизнью',
    junk: 'ненужный суффикс',
    badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Есть место под скорость.', mods: [
        ['60% increased Armour', '60% увеличение брони', ''],
        ['38% reduced Chill Duration on you', '38% уменьшение длительности охлаждения на вас', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Слабая скорость занимает место.', mods: [
        ['15% increased Movement Speed', '15% повышение скорости передвижения', 'bad'],
        ['38% reduced Chill Duration on you', '38% уменьшение длительности охлаждения на вас', ''],
      ] },
      { kind: 'sell', title: 'Другой рецепт', why: '35% есть: иди в синий.', mods: [
        ['35% increased Movement Speed', '35% повышение скорости передвижения', 'good'],
        ['38% reduced Chill Duration on you', '38% уменьшение длительности охлаждения на вас', ''],
      ] },
    ],
  },
  'ring': {
    goal: 'суффикс редкости от 15%',
    junk: 'место под сопротивление молнии',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Встроенная редкость не в счёт.', mods: [
        ['+80 to maximum Mana', '+80 к максимуму маны', ''],
        ['16% increased Rarity of Items found', '16% повышение редкости найденных предметов', 'good'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Редкости мало.', mods: [
        ['+80 to maximum Mana', '+80 к максимуму маны', ''],
        ['9% increased Rarity of Items found', '9% повышение редкости найденных предметов', 'bad'],
      ] },
      { kind: 'trash', title: 'Мимо: молния уже есть', why: 'Сущность не подойдёт.', mods: [
        ['16% increased Rarity of Items found', '16% повышение редкости найденных предметов', 'good'],
        ['+33% to Lightning Resistance', '+33% к сопротивлению молнии', 'bad'],
      ] },
    ],
  },
  'staff': {
    goal: 'урон чар или уровни стихии в префиксе',
    junk: 'ненужный суффикс',
    badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Сильный префикс, суффикс не жалко.', mods: [
        ['+5 to Level of all Lightning Spell Skills', '+5 к уровню всех умений чар молнии', 'good'],
        ['+22 to Intelligence', '+22 к интеллекту', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Префикс без урона.', mods: [
        ['+80 to maximum Mana', '+80 к максимуму маны', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
      { kind: 'sell', title: 'Сущность не нужна', why: 'Скорость уже есть.', mods: [
        ['90% more Spell Damage', 'На 90% больше урона от чар', 'good'],
        ['35% increased Cast Speed', '35% повышение скорости сотворения чар', 'keep'],
      ] },
    ],
  },
  'crossbow': {
    goal: 'урон в префиксе',
    junk: 'ненужный суффикс',
    badge: 'заменим',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Есть урон, суффикс не жалко.', mods: [
        ['130% increased Physical Damage', '130% увеличение физического урона', 'good'],
        ['+22 to Strength', '+22 к силе', 'swap'],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Префикс без урона.', mods: [
        ['+120 to Accuracy Rating', '+120 к меткости', 'bad'],
        ['+22 to Strength', '+22 к силе', ''],
      ] },
      { kind: 'sell', title: 'Сущность не нужна', why: 'Скорость уже есть.', mods: [
        ['130% increased Physical Damage', '130% увеличение физического урона', 'good'],
        ['15% increased Attack Speed', '15% повышение скорости атаки', 'keep'],
      ] },
    ],
  },
  'essence-wand': {
    goal: '+3 ко всем чарам, без урона чар',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Добавим урон сущностью.', mods: [
        ['+3 to Level of all Spell Skills', '+3 к уровню всех умений чар', 'good'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Уровней мало.', mods: [
        ['+2 to Level of all Spell Skills', '+2 к уровню всех умений чар', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
    ],
  },
  'essence-staff': {
    goal: '+5 к чарам молнии, без скорости сотворения',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Добавим скорость сущностью.', mods: [
        ['+5 to Level of all Lightning Spell Skills', '+5 к уровню всех умений чар молнии', 'good'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Уровней мало.', mods: [
        ['+2 to Level of all Lightning Spell Skills', '+2 к уровню всех умений чар молнии', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
    ],
  },
  'target-amulet': {
    goal: '+3 к умениям снарядов',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Добавим жизнь.', mods: [
        ['+3 to Level of all Projectile Skills', '+3 к уровню всех умений снарядов', 'good'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
      { kind: 'trash', title: 'Мусорка', why: 'Уровней мало.', mods: [
        ['+1 to Level of all Projectile Skills', '+1 к уровню всех умений снарядов', 'bad'],
        ['+22 to Intelligence', '+22 к интеллекту', ''],
      ] },
    ],
  },
  'target-gloves': {
    goal: '16% скорости атаки',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Добавим жизнь.', mods: [['16% increased Attack Speed', '16% повышение скорости атаки', 'good']] },
      { kind: 'trash', title: 'Мусорка', why: 'Скорость слабая.', mods: [['7% increased Attack Speed', '7% повышение скорости атаки', 'bad']] },
    ],
  },
  'target-ring': {
    goal: 'редкость от 15%, без хаоса',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Добавим сопротивление хаосу.', mods: [['15% increased Rarity of Items found', '15% повышение редкости найденных предметов', 'good']] },
      { kind: 'trash', title: 'Мусорка', why: 'Редкости мало.', mods: [['9% increased Rarity of Items found', '9% повышение редкости найденных предметов', 'bad']] },
    ],
  },
  'target-boots': {
    goal: '35% скорости передвижения',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Добавим жизнь.', mods: [['35% increased Movement Speed', '35% повышение скорости передвижения', 'good']] },
      { kind: 'trash', title: 'Мусорка', why: 'Скорости мало.', mods: [['20% increased Movement Speed', '20% повышение скорости передвижения', 'bad']] },
    ],
  },
  'sell-bow': {
    goal: 'от 160% физического урона, продаём без крафта',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Дорого и так.', mods: [['172% increased Physical Damage', '172% увеличение физического урона', 'good']] },
      { kind: 'trash', title: 'Мусорка', why: 'Физы мало.', mods: [['60% increased Physical Damage', '60% увеличение физического урона', 'bad']] },
    ],
  },
  'sell-helm': {
    goal: 'от 95% энергетического щита, продаём без крафта',
    junk: '',
    badge: '',
    cards: [
      { kind: 'keep', title: 'Берём', why: 'Щит высокий.', mods: [['98% increased Energy Shield', '98% увеличение энергетического щита', 'good']] },
      { kind: 'trash', title: 'Мусорка', why: 'Щита мало.', mods: [['40% increased Energy Shield', '40% увеличение энергетического щита', 'bad']] },
    ],
  },
};
