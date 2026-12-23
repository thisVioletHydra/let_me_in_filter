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

export type CraftTree = { title: string, note: string, source: string, root: CraftNode };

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
