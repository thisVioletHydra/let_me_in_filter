export type Term = { EN: string, RU: string };

export type CraftNode = {
  id: string
  // Что кидаем. Пусто у основы и у концовок.
  use: string[]
  // Картинка карточки, если на ней нечего кидать.
  art?: string
  title?: string
  result: string
  find?: Term[]
  details: string[]
  tone?: 'good' | 'trash'
  branches?: { when: string, node: CraftNode }[]
};

type CraftTree = { title: string, note: string, source: string, root: CraftNode };

// Названия свойств, диапазоны и правила предметов сверены с PoE2DB.
const speed: Term = { EN: '(17–19)% increased Attack Speed', RU: '(17–19)% повышение скорости атаки' };
const percent: Term = { EN: '(135–169)% increased Physical Damage', RU: '(135–169)% увеличение физического урона' };

function trash(id: string, result: string): CraftNode {
  return {
    id,
    use: [],
    title: 'В продажу или помойку',
    result,
    tone: 'trash',
    details: ['Дальше не вкладывай: следующий самострел дешевле, чем спасать этот.', 'Перед тем как выбросить, глянь цену похожих на торговой площадке.'],
  };
}

function win(id: string, result: string): CraftNode {
  return {
    id,
    use: [],
    title: 'Забираем',
    result,
    tone: 'good',
    details: ['Свободный суффикс можно докинуть обычной сферой возвышения: уровень снарядов или крит, если его ещё нет.', 'Если самострел уже хорош, сначала оцени его на торговой площадке, а потом решай, вкладывать ли дальше.'],
  };
}

function exalt(id: string, result: string): CraftNode {
  return {
    id,
    use: ['Omen of Sinistral Exaltation', 'Exalted Orb'],
    result,
    find: [percent],
    details: [
      'Сначала нажми ПКМ по предзнаменованию в инвентаре, чтобы оно стало активным. Потом сферу возвышения на самострел.',
      'Предзнаменование заставляет сферу добавить именно префикс. Какой префикс выпадет, решает случай.',
      'От 135% физического урона берём. На 81 уровне предмета максимум 169%, свойство на 170–179% бывает только с 82 уровня.',
    ],
    branches: [
      { when: 'Выпало 135%+', node: win(id + '-win', 'Сильный физический урон и скорость атаки.') },
      { when: 'Не выпало', node: trash(id + '-trash', 'Префикс мимо.') },
    ],
  };
}

function perfect(id: string, removed: string, next: string): CraftNode {
  return {
    id,
    use: ['Omen of Sinistral Crystallisation', 'Perfect Essence of Abrasion'],
    result: removed + ' Взамен 25–33% урона в виде дополнительного физического.',
    details: [
      'Сначала ПКМ по предзнаменованию, чтобы оно стало активным. Проверь это до сущности.',
      'Предзнаменование разрешает сущности снять только префикс.',
      'Это единственная сущность на этом пути: вторую на ту же вещь игра не даст кинуть.',
    ],
    branches: [{ when: 'Всегда', node: exalt(id + '-exalt', next) }],
  };
}

export const craftTrees: CraftTree[] = [{
  title: 'Изящный самострел',
  note: 'Основа: синий самострел с топовой скоростью атаки. На одной вещи может быть только одна эссенция.',
  source: 'https://poe2db.tw/ru/Crossbows#ModifiersCalc',
  root: {
    id: 'base',
    use: [],
    art: 'magic-bases/Elegant_Crossbow.webp',
    title: 'Синий самострел',
    result: 'Elegant Crossbow · Изящный самострел. Лучше уровень предмета 75+.',
    find: [speed],
    details: [
      'Скорость атаки 17–19% это высший тир суффикса. Её и бережём.',
      'Префикс вроде молнии 3–52 слабый. Дешёвая ветка его оставляет, дорогая убирает.',
      'На уровне ниже 75 не выпадет физический урон выше 154%.',
    ],
    branches: [
      {
        when: 'Дёшево',
        node: {
          id: 'greater',
          use: ['Greater Essence of Abrasion'],
          result: 'Станет редким. Добавится физический урон от 21–32 до 36–54. Скорость и старый префикс останутся.',
          details: [
            'ПКМ по сущности, потом ЛКМ по синему самострелу. Предзнаменования не нужны.',
            'После этого остаётся один свободный префикс под % физического урона.',
          ],
          branches: [{ when: 'Всегда', node: exalt('cheap', 'Добавит один префикс в свободный слот.') }],
        },
      },
      {
        when: 'Дороже, но сильнее',
        node: {
          id: 'regal',
          use: ['Regal Orb'],
          result: 'Станет редким и получит одно случайное свойство. Смотри, что выпало.',
          details: ['Удерживай Alt, чтобы увидеть, префикс это или суффикс.'],
          branches: [
            { when: 'Выпал суффикс', node: perfect('perfect', 'Единственный префикс (молния) исчезнет.', 'Два префикса свободны. Добавит один из них.') },
            {
              when: 'Префикс: физ. урон 135%+',
              node: exalt('lucky', 'Сущность не трогаем, чтобы не снести удачный префикс. Добавит последний префикс.'),
            },
            { when: 'Другой префикс', node: trash('regal-trash', 'Два слабых префикса. Предзнаменование сюда тратить не стоит.') },
          ],
        },
      },
      {
        when: 'Уже кинул эссенцию крита',
        node: exalt('crit', 'Молния остаётся. Два префикса свободны, вторую эссенцию игра не даст кинуть.'),
      },
    ],
  },
}];

// Белые базы под % физического урона: крафтим до синей и продаём. Тиры сверены с PoE2DB.
export const physBases = [
  { base: 'Holy Longsword', ru: 'Святой длинный меч', level: 82, kind: 'sword', hint: '% физ. урона на продажу', melee: 5, source: 'https://poe2db.tw/us/Two_Hand_Swords#ModifiersCalc' },
  { base: 'Ornate Knife', ru: 'Украшенный нож', level: 82, kind: 'dagger', hint: '% физ. урона на продажу', melee: 4, source: 'https://poe2db.tw/us/Daggers#ModifiersCalc' },
];

export function physTree({ base, ru, level, melee, source }: typeof physBases[number]): CraftTree {
  const physical: Term = { EN: '(135–179)% increased Physical Damage', RU: '(135–179)% увеличение физического урона' };
  const levels: Term = { EN: '+' + melee + ' to Level of all Melee Skills', RU: '+' + melee + ' к уровню всех умений ближнего боя' };

  return {
    title: base + ' · % физ. урона на продажу',
    note: 'Дорогой меч или нож делает одно свойство: % физического урона. Оно выпадает редко, большинство баз уйдёт в мусор. Крафтить дальше синей не нужно.',
    source,
    root: {
      id: 'base',
      use: [],
      art: 'magic-bases/' + base.replaceAll(' ', '_') + '.webp',
      title: 'Белая база',
      result: base + ' · ' + ru + ', уровень предмета ' + level + '+.',
      details: [
        'С 82 уровня возможен лучший тир: 170–179% физического урона.',
        'Белую exceptional с лишними гнёздами не крафти, продавай как есть.',
        'Не оскверняй.',
      ],
      branches: [{ when: 'Шаг 1', node: {
        id: 'transmute',
        use: ['Perfect Orb of Transmutation'],
        result: 'Станет синей с одним свойством.',
        details: ['Можно взять Greater Orb of Transmutation: дешевле, но слабые тиры выпадают чаще.'],
        branches: [{ when: 'Всегда', node: {
          id: 'augment',
          use: ['Perfect Orb of Augmentation'],
          result: 'Добавит второе свойство. Зажми Alt и смотри тиры.',
          find: [physical, levels],
          details: ['У свойств T1 лучший. Нужен % физического урона T1–T3, это от 135%.'],
          branches: [
            { when: '% физ. урона T1–T3', node: {
              id: 'sell',
              use: [],
              title: 'Продавай синим',
              tone: 'good',
              result: 'Дальше ничего не кидай. Уровни умений ближнего боя добавляют цены.',
              details: ['Перед продажей глянь похожие лоты на торговой площадке.'],
            } },
            { when: 'Только плоский физ. урон', node: {
              id: 'flat',
              use: ['Perfect Regal Orb'],
              title: 'Продать дешевле или рискнуть',
              result: 'Perfect Regal Orb может добавить % физического урона. Шанс маленький.',
              details: ['Если лоты с таким плоским уроном уже что-то стоят, надёжнее продать как есть.'],
            } },
            { when: 'Мимо', node: {
              id: 'trash',
              use: [],
              title: 'Выбросить',
              tone: 'trash',
              result: 'Следующая база дешевле, чем спасать эту.',
              details: ['Сам белый предмет стоит мало.'],
            } },
          ],
        } }],
      } }],
    },
  };
}

// Редкий двуручный меч. Порядок взят из гайда под Greatsword, свойства у двуручных мечей общие (PoE2DB).
export const khanda = { base: 'Khanda', ru: 'Кханда', kind: 'sword', level: 81, hint: 'Редкий физ. меч под крафт' };

export const khandaTree: CraftTree = {
  title: 'Khanda · редкий физический меч',
  note: 'Быстрый двуручный меч, удары разрушают броню. По урону самой базы Greatsword и Holy Longsword чуть сильнее. Цен на готовую Khanda у нас нет: окупится ли крафт, не посчитано.',
  source: 'https://note.com/poe2note/n/n5ca2a43bf9f9?hl=en',
  root: {
    id: 'base',
    use: [],
    art: 'magic-bases/Khanda.webp',
    title: 'Синяя Khanda',
    result: 'Уровень предмета 81+, с префиксом % физического урона.',
    find: [{ EN: '(135–179)% increased Physical Damage', RU: '(135–179)% увеличение физического урона' }],
    details: [
      'Купи синюю или сделай из белой: Perfect Orb of Transmutation и Perfect Orb of Augmentation.',
      '170–179% выпадает только с 82 уровня предмета.',
      'Нет % физического урона: продолжать незачем.',
    ],
    branches: [{ when: 'Шаг 1', node: {
      id: 'essence',
      use: ['Greater Essence of Abrasion'],
      result: 'Станет редким, добавится плоский физический урон от 21–32 до 36–54.',
      details: [
        'ПКМ по сущности, потом ЛКМ по мечу.',
        'Если на мече уже есть плоский физический урон, эта сущность не подойдёт.',
      ],
      branches: [{ when: 'Шаг 2', node: {
        id: 'jawbone',
        use: ['Omen of Sinistral Necromancy', 'Preserved Jawbone'],
        result: 'Добавит осквернённый префикс. Выбери его в Well of Souls.',
        details: ['Сначала активируй предзнаменование, чтобы добавился именно префикс.'],
        branches: [{ when: 'Шаг 3', node: {
          id: 'suffixes',
          use: ['Omen of Greater Exaltation', 'Greater Exalted Orb'],
          result: 'Два свойства разом. Ищем скорость атаки, уровни умений ближнего боя, крит.',
          details: ['Свободный суффикс потом добивай обычным Exalted Orb.'],
          branches: [
            { when: 'Достаточно', node: {
              id: 'done',
              use: [],
              title: 'Забираем',
              tone: 'good',
              result: 'Вставь руны на % физического урона (Greater Iron Rune, 18%).',
              details: [
                'Гнёзда добавляет Artificer\'s Orb. Третье гнездо даёт только осквернение, а оно может испортить меч.',
                'Перед Vaal Orb проверь цену похожих мечей.',
              ],
            } },
            { when: 'Хочешь +3 к атакам', node: {
              id: 'battle',
              use: ['Omen of Dextral Crystallisation', 'Perfect Essence of Battle'],
              result: 'Заменит случайный суффикс на +3 к уровню всех умений атак.',
              details: [
                'На вещи одно ремесленное свойство. Для второго сначала нужна руна Astrid\'s Creativity в гнезде.',
                'Предзнаменование бережёт префиксы: активируй его до сущности.',
              ],
            } },
          ],
        } }],
      } }],
    } }],
  },
};
