import { pools } from './affinity.ts';

import offers from '../../data/affinity-offers.json' with { type: 'json' };

function profile(title: string, why: string, lesser: string, moderate: string, greater: string) {
  return { title, why, priority: [lesser, moderate, greater].map(line => line.split(' ')) };
}

export const builds = [
  profile('Крит и пригвождение', 'Для физических атак с частыми критами. Удачливый урон Subdual работает только по пригвождённой цели.', 'Menace Impact Assault', 'Subdual Marksman Reaper', 'Impact Menace Assault'),
  profile('Приспешники', 'Для постоянной армии важны выживаемость и удержание ресурсов. Horde выбирай для временных приспешников.', 'Leadership Influence Defiance', 'Leadership Horde Influence', 'Leadership Influence Defiance'),
  profile('Временные миньоны', 'Дополнительные временные приспешники дают больше атак одновременно. Проверь, что умение использует этот лимит.', 'Leadership Influence Defiance', 'Horde Leadership Influence', 'Leadership Influence Defiance'),
  profile('Яд', 'Для частых попаданий. Дополнительный яд полезен, если успеваешь набрать максимум стаков до их истечения.', 'Wasting Entropy Assault', 'Virulence Entropy Bewitchment', 'Wasting Entropy Assault'),
  profile('Кровотечение', 'Для физических атак с кровотечением. Усугубление особенно ценно, когда цель стоит на месте.', 'Wasting Impact Assault', 'Anemia Viscera Berserk', 'Impact Wasting Assault'),
  profile('Поджог', 'Быстрый урон состояний и снижение сопротивления огню усиливают поджог. Поддерживай его на боссе.', 'Wasting Molten Arcana', 'Scorching Infernal Molten', 'Molten Wasting Arcana'),
  profile('Холод', 'Для чар с постоянным охлаждением. Arctic раскрывается в длинном бою, если охлаждение не спадает.', 'Glacial Arcana Menace', 'Arctic Gelid Glacial', 'Glacial Arcana Menace'),
  profile('Молния · снаряды чар', 'Цепь ускоряет зачистку групп. Против одиночного босса без дополнительных целей она менее полезна.', 'Arcana Fulmination Menace', 'Slinger Static Charged', 'Fulmination Arcana Menace'),
  profile('Хаос и проклятия', 'Для чар хаоса с несколькими проклятиями. Дополнительное проклятие приносит пользу, если ты его действительно накладываешь.', 'Entropy Bewitchment Arcana', 'Bewitchment Entropy Liturgy', 'Entropy Bewitchment Arcana'),
  profile('Тотемы атак', 'Приоритет у лимита тотемов и скорости их атак. Дополнительный тотем нужно успевать выставлять.', 'Assault Impact Agility', 'Monument Berserk Agility', 'Assault Impact Agility'),
  profile('Тотемы чар', 'Учитываем лимит тотемов и скорость сотворения чар. Бонусы к атакам здесь не нужны.', 'Arcana Agility Anima', 'Idolatry Siege Anima', 'Arcana Anima Agility'),
  profile('Поддержка аурами', 'Для игры рядом с союзниками. Смотри на силу аур и бонусы в присутствии, особенно если группа держится вместе.', 'Influence Defiance Aegis', 'Influence Vigour Morale', 'Influence Defiance Aegis'),
];

type Affinity = typeof pools[number][number];
export type Combination = Affinity[];

export function shortName(item: Affinity) {
  return item.name.split(' ')[1];
}

export function marketMatch(items: Combination) {
  if (items.length !== 2)
    return undefined;

  return offers.find(row => row.lesser === shortName(items[0]) && row.moderate === shortName(items[1]));
}

export const offerCount = offers.reduce((total, row) => total + row.count, 0);

const weights = [[25, 20, 15], [45, 33, 22], [30, 25, 20]];

export function rank(build: typeof builds[number], greater: boolean) {
  const points = new Map<Affinity, number>();

  for (const [index, pool] of pools.entries()) {
    for (const item of pool) {
      const place = build.priority[index].indexOf(shortName(item));

      points.set(item, weights[index][place] ?? 0);
    }
  }

  const results = [];

  for (const lesser of pools[0]) {
    for (const moderate of pools[1]) {
      for (const extra of greater ? pools[2] : [undefined]) {
        const items = extra ? [lesser, moderate, extra] : [lesser, moderate];
        const score = items.reduce((sum, item) => sum + (points.get(item) ?? 0), 0);
        const tags = new Set(items.map(item => item.tag)).size;

        results.push({ items, score, tags });
      }
    }
  }

  return results.sort((left, right) => right.score - left.score || left.tags - right.tags);
}
