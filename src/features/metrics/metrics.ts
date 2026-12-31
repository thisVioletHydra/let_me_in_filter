// How fresh each catalog section is. Dates come from the data itself, so the page cannot claim more than was done.
export type Freshness = 'fresh' | 'aging' | 'stale';

export type Stamp = {
  // What the date is about: «Цены», «Сверка», «Данные».
  label: string,
  at: Date | undefined,
  // Refreshed by the Pages build every half hour. Everything else is updated by hand.
  auto?: boolean,
};

// What players say about a farm strategy. No verdict means nobody has checked, never that it works.
export const verdicts = {
  works: 'доход измерен',
  disputed: 'нужен замер',
  unchecked: 'не проверено',
  fake: 'опровергнуто',
} as const;

type Verdict = keyof typeof verdicts;
export type FarmVerdict = { value?: string, checked?: string };
export type FarmRow = { id: string, name: string, verdict: Verdict, checked: Date | undefined };

const order = Object.keys(verdicts);

export function farmRows(strategies: { id: string, name: string, verdict?: FarmVerdict }[]): FarmRow[] {
  return strategies.map(({ id, name, verdict }) => {
    const value = verdict?.value;
    const known: Verdict = value === 'works' || value === 'disputed' || value === 'fake' ? value : 'unchecked';

    return { id, name, verdict: known, checked: readDate(verdict?.checked) };
  }).sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict));
}

export type MetricRow = {
  id: string,
  name: string,
  // Catalog view the row opens.
  group: string,
  category?: string,
  stamps: Stamp[],
};

const hour = 3_600_000;
const day = 24 * hour;
// Green up to the first limit, yellow up to the second, red after it.
const limits = { auto: [2 * hour, day], manual: [3 * day, 8 * day] } as const;

// Data files write «25.12.2026», «2026-12-24» or a full ISO time. A day without a time is read as local noon.
export function readDate(value: string | undefined): Date | undefined {
  if (value === undefined || value === '')
    return undefined;

  const dotted = /^(\d{2})\.(\d{2})\.(\d{4})$/u.exec(value);
  const text = dotted ? `${dotted[3]}-${dotted[2]}-${dotted[1]}` : value;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/u.test(text) ? `${text}T12:00:00` : text);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function freshness({ at, auto }: Stamp, now: number): Freshness {
  if (at === undefined)
    return 'stale';

  const [fresh, aging] = limits[auto ? 'auto' : 'manual'];
  const age = now - at.getTime();

  return age <= fresh ? 'fresh' : age <= aging ? 'aging' : 'stale';
}

const ranks: Record<Freshness, number> = { fresh: 0, aging: 1, stale: 2 };

// A section is only as fresh as its worst date.
export function rowFreshness(row: MetricRow, now: number): Freshness {
  return row.stamps.map((stamp) => freshness(stamp, now)).reduce((worst, next) => ranks[next] > ranks[worst] ? next : worst, 'fresh');
}

// Hand-updated data first, the oldest on top: this is the order to work through it. Automatic sections follow.
export function updateQueue(rows: MetricRow[]): MetricRow[] {
  const oldest = (row: MetricRow) => Math.min(...row.stamps.filter((stamp) => stamp.auto !== true).map((stamp) => stamp.at?.getTime() ?? 0));

  return [...rows].sort((a, b) => oldest(a) - oldest(b));
}
