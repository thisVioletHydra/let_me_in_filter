// Расчёт пути до 100 уровня. Опыт по уровням из PoE2DB /Experience.
export const levelChecked = '2027-01-01';

// Всего опыта на уровне: первый элемент это 1 уровень, последний 100.
export const totals = [
  0,
  525,
  1760,
  3781,
  7184,
  12186,
  19324,
  29377,
  43181,
  61693,
  85990,
  117506,
  157384,
  207736,
  269997,
  346462,
  439268,
  551295,
  685171,
  843709,
  1030734,
  1249629,
  1504995,
  1800847,
  2142652,
  2535122,
  2984677,
  3496798,
  4080655,
  4742836,
  5490247,
  6334393,
  7283446,
  8348398,
  9541110,
  10874351,
  12361842,
  14018289,
  15859432,
  17905634,
  20171471,
  22679999,
  25456123,
  28517857,
  31897771,
  35621447,
  39721017,
  44225461,
  49176560,
  54607467,
  60565335,
  67094245,
  74247659,
  82075627,
  90631041,
  99984974,
  110197515,
  121340161,
  133497202,
  146749362,
  161191120,
  176922628,
  194049893,
  212684946,
  232956711,
  255001620,
  278952403,
  304972236,
  333233648,
  363906163,
  397194041,
  433312945,
  472476370,
  514937180,
  560961898,
  610815862,
  664824416,
  723298169,
  786612664,
  855129128,
  929261318,
  1009443795,
  1096169525,
  1189918242,
  1291270350,
  1400795257,
  1519130326,
  1646943474,
  1784977296,
  1934009687,
  2094900291,
  2268549086,
  2455921256,
  2658074992,
  2876116901,
  3111280300,
  3364828162,
  3638186694,
  3932818530,
  4250334444,
];

// Сколько опыта нужно с уровня level до следующего.
export const need = (level: number) => totals[level] - totals[level - 1];

// Уровни зоны: T15 79, T16 80, заражение и очищенная зона дают ещё по +1. «% за карту» замеряется на 80.
export const areaLevels = [79, 80, 81, 82];
const measuredArea = 80;

// Доля опыта после штрафа за разницу уровней. Форма формулы взята из PoE1, степень 1,3 замерена сообществом:
// в файлах игры формулы нет, поэтому это оценка.
export function penalty(level: number, area = measuredArea): number {
  const over = Math.max(0, level - area - 3 - Math.floor(level / 16));

  return ((level + 5) / (level + 5 + over ** 2.5)) ** 1.3;
}

export const tabletBonus = 0.45; // три таблички по 15% (ролл 12–18%)
export const runeBonus = 0.02;
export const deathLoss = 0.1;
export const omenLoss = 0.025;

export type Run = {
  level: number, // 90–99
  filled: number, // сколько процентов полоски уже набрано
  perMap: number, // процентов полоски за карту на этом уровне без усилений
  minutes: number, // минут на карту
  deaths: number, // смертей в час
  tablets: boolean,
  rune: boolean,
  omen: boolean,
  area: number, // уровень зоны на картах
};

type Step = { level: number, hours: number, total: number };

// Часы на каждый уровень от текущего до 100. Infinity: смерти съедают всё набранное.
export function path(run: Run): Step[] {
  const base = run.perMap / 100 * need(run.level) / penalty(run.level);
  const bonus = 1 + (run.tablets ? tabletBonus : 0) + (run.rune ? runeBonus : 0);
  const loss = run.omen ? omenLoss : deathLoss;
  const steps: Step[] = [];
  let total = 0;

  for (let level = run.level; level < 100; level++) {
    const rate = base * penalty(level, run.area) * bonus * 60 / run.minutes - run.deaths * loss * need(level);
    const left = need(level) * (level === run.level ? 1 - run.filled / 100 : 1);
    const hours = rate > 0 ? left / rate : Infinity;
    total += hours;
    steps.push({ level: level + 1, hours, total });
  }

  return steps;
}
