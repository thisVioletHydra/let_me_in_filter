import data from './data/farm-research.json' with { type: 'json' };

export type Source = { kind: 'general' | 'author' | 'measure', by: string, url: string, date?: string, evidence?: string };
export type Research = { level: 0 | 1 | 2 | 3, label: string, sources: Source[], missing: string };
type RouteResearch = { sources: Source[], draft?: string };

// Доказательства — не проценты уверенности. Отчёт об оценке лута не равен замеру чистой прибыли.
export function judgeResearch(entry?: RouteResearch): Research {
  const { sources = [], draft } = entry ?? {};
  if (sources.length === 0)
    return { level: 0, label: 'Нет источников', sources, missing: 'Маршрут не проверен, не вкладывайся без теста.' };

  if (draft !== undefined)
    return { level: 1, label: 'Нужна проверка', sources, missing: draft };

  if (sources.some(source => source.kind === 'measure'))
    return { level: 3, label: 'Есть замер', sources, missing: 'Это результат автора, а не обещание прибыли. Мы не повторяли его забеги.' };

  if (sources.some(source => source.kind === 'author'))
    return { level: 2, label: 'Есть отчёт', sources, missing: 'Есть опыт игроков, но чистый доход за всё время не подтверждён.' };

  return { level: 1, label: 'Механика', sources, missing: 'Есть описание механики, но нет проверенного финансового результата.' };
}

export function researchOf(key: string): Research {
  return judgeResearch((data as Record<string, RouteResearch>)[key]);
}
