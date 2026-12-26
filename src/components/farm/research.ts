import data from '../../data/farm-research.json' with { type: 'json' };

export type Source = { kind: 'general' | 'author' | 'measure', by: string, url: string };
export type Research = { percent: 0 | 25 | 50 | 75 | 100, sources: Source[], missing: string };

const all = data as Record<string, { sources: Source[], popular?: boolean, draft?: string }>;

// The percent follows from the recorded sources and is never set by hand.
// Reddit is closed to the agents that collect the sources, so no route has it yet.
const noReddit = ' Reddit не открывали: он нам закрыт.';

export function researchOf(key: string): Research {
  const draft = all[key]?.draft;
  const found = judge(key);

  // Sources do not make a guide: a draft whose steps explain neither the run nor the profit stays low.
  if (draft !== undefined) return { ...found, percent: 25, missing: 'Черновик. ' + draft };

  return found.sources.length ? { ...found, missing: found.missing + noReddit } : found;
}

function judge(key: string): Research {
  const { sources = [], popular = false } = all[key] ?? {};
  const own = sources.filter(source => source.kind !== 'general');
  const measured = new Set(own.filter(source => source.kind === 'measure').map(source => source.by)).size;

  if (sources.length === 0) return { percent: 0, sources, missing: 'Ещё не искали.' };

  if (own.length === 0) return { percent: 25, sources, missing: 'Есть только общее по лиге. Нужен стример или сайт именно про этот маршрут.' };

  // Two people describing a run say nothing about what it pays, so without a measurement a route stays at half.
  if (measured === 0) return { percent: 50, sources, missing: 'Дохода никто не замерил.' };

  if (!popular || measured < 3) return { percent: 75, sources, missing: 'До 100% нужно: маршрут сейчас массово гоняют и есть замеры трёх разных авторов.' };

  return { percent: 100, sources, missing: 'Замеры трёх авторов сходятся в том, что фарм платит. Сами мы их не перепроверяли.' };
}
