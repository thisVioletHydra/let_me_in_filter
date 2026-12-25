import type { CatalogItem } from './catalog.ts';

type Pair = { en?: string, ru?: string, hit?: boolean };

// Header properties of an item: they stand next to its kind, not among the description lines.
const services = [
  ['limit', 'Limited to', 'Ограничение'],
  ['category', 'Category', 'Категория'],
  ['cost', 'Cost Multiplier', 'Множитель расхода ресурсов'],
  ['level', 'Minimum Modifier Level', 'Минимальный уровень свойства'],
] as const;
const serviceNames: string[] = services.flatMap(([, english, russian]) => [english, russian]);

function serviceName(line: string): string {
  return line.slice(0, Math.max(0, line.indexOf(':')));
}

function serviceLines(lines: string[]): Map<string, string> {
  return new Map(lines.filter((line) => serviceNames.includes(serviceName(line))).map((line) => [serviceName(line), line]));
}

// poe2db leaks internal stat ids such as «local jewel effect base radius [300]».
function clean(line: string): string {
  return line.replaceAll(/(?:,[ \t]*)?\b[a-z][a-z0-9_+%\- ]*[ \t]\[[\d, ]+\]/gu, '').replaceAll('&nbsp', '').trim();
}

function description(lines: string[]): string[] {
  return lines.filter((line) => !serviceNames.includes(serviceName(line))).map(clean).filter(Boolean);
}

// How likely two lines say the same: translations keep their numbers.
function likeness(en: string, ru: string): number {
  const first: string[] = en.match(/\d+(?:\.\d+)?/gu) ?? [];
  const second: string[] = ru.match(/\d+(?:\.\d+)?/gu) ?? [];
  const total = first.length + second.length;
  const shared = first.filter((value) => second.includes(value)).length;

  return total === 0 ? 1 : 0.1 + 4 * shared / total;
}

// Puts translations side by side. A line without a counterpart gets its own row and moves nothing else.
export function alignLines(en: string[], ru: string[]): Pair[] {
  if (en.length === ru.length)
    return en.map((line, index) => ({ en: line, ru: ru[index] }));

  const best = Array.from({ length: en.length + 1 }, () => Array.from<number>({ length: ru.length + 1 }).fill(0));

  for (let left = en.length - 1; left >= 0; left--) {
    for (let right = ru.length - 1; right >= 0; right--)
      best[left][right] = Math.max(best[left + 1][right], best[left][right + 1], best[left + 1][right + 1] + likeness(en[left], ru[right]));
  }

  const rows: Pair[] = [];
  let left = 0;
  let right = 0;
  while (left < en.length || right < ru.length) {
    if (left < en.length && right < ru.length && best[left][right] === best[left + 1][right + 1] + likeness(en[left], ru[right]))
      rows.push({ en: en[left++], ru: ru[right++] });
    else if (right >= ru.length || (left < en.length && best[left][right] === best[left + 1][right]))
      rows.push({ en: en[left++] });
    else
      rows.push({ ru: ru[right++] });
  }

  return rows;
}

// Some items have no text on poe2db; the card still says what kind of thing it is.
const fallbacks: [(item: CatalogItem) => boolean, Pair][] = [
  [(item) => item.name === 'Albino Rhoa Feather', { en: 'A discarded avian feather with an unknown purpose.', ru: 'Брошенное птичье перо неизвестного назначения.' }],
  [(item) => item.name === 'Gold', { en: 'The currency of in-game vendors.', ru: 'Деньги для торговцев в игре.' }],
  [(item) => item.name.endsWith(' Relic'), { en: 'A relic for the Trial of the Sekhemas.', ru: 'Реликвия для Испытания Сехем.' }],
  [(item) => item.name === 'Djinn Barya', { en: 'Grants entry to the Trial of the Sekhemas.', ru: 'Пропуск в Испытание Сехем.' }],
  [(item) => item.group === 'Экипировка' || item.rules.some((rule) => rule.header.includes('chance preset')), { en: 'An equipment base.', ru: 'База экипировки.' }],
];

export function itemFacts(item: CatalogItem & { level?: number }): Pair[] {
  const facts: Pair[] = [{ en: item.en?.kind ?? (item.group === 'Экипировка' ? 'Equipment' : 'Item'), ru: item.info?.kind ?? item.label }];
  if (item.level)
    facts.push({ en: `Gem level ${item.level}`, ru: `Уровень камня ${item.level}` });

  if (item.info?.requires || item.en?.requires)
    facts.push({ en: item.en?.requires, ru: item.info?.requires });

  const en = serviceLines(item.en?.stats ?? []);
  const ru = serviceLines(item.info?.stats ?? []);

  for (const [key, english, russian] of services) {
    const row = { en: en.get(english), ru: ru.get(russian) };
    // poe2db spells the Russian limit «Максимум», which the description import drops as a stack line.
    if (key === 'limit' && row.en)
      row.ru = row.en.replace('Limited to', 'Максимум').replace('Ancient Augment', 'Древний усилитель');

    if (row.en || row.ru)
      facts.push({ en: row.en, ru: row.ru });
  }

  if (item.lines.length === 0 && item.enLines.length === 0) {
    const fallback = fallbacks.find(([matches]) => matches(item));
    if (fallback)
      facts.push(fallback[1]);
  }

  return facts;
}

// How to use an item of this kind. It is the same for the whole group, so it stays out of the description.
export function itemUsage(item: Pick<CatalogItem, 'en' | 'info'>): Pair | undefined {
  // Every stackable item repeats the unstack note; it says nothing about the item.
  const hint = (value: string | undefined) => clean((value ?? '').replace('Shift click to unstack.', '')) || undefined;
  const usage = { en: hint(item.en?.hint), ru: hint(item.info?.hint) };

  return usage.en || usage.ru ? usage : undefined;
}

export function itemLines(item: Pick<CatalogItem, 'en' | 'info'>, hit: string): Pair[] {
  const rows = alignLines(description(item.en?.stats ?? []), description(item.info?.stats ?? []));

  return rows.map((row) => ({ ...row, hit: hit !== '' && row.ru === clean(hit) }));
}
