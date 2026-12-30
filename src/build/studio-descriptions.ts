import fsPromises from 'node:fs/promises';
import process from 'node:process';

// Official Russian item texts from poe2db, collected once so Studio never calls poe2db at runtime.
const marketFile = new URL('../../pages-data/market.json', import.meta.url);
const output = new URL('../shared/data/item-descriptions.ru.json', import.meta.url);
const userAgent = 'let_me_in_filter (https://github.com/thisVioletHydra/let_me_in_filter)';
const parallel = 3;

export type ItemDescription = {
  ru: string,
  kind?: string,
  requires?: string,
  stats: string[],
  hint?: string,
  flavour?: string,
  // Shown in place of the price when an item has no single market price.
  priceNote?: string,
  // A hand-checked price for items poe.ninja does not quote.
  estimate?: { divines: number, date: string },
};

const entities = new Map([['&amp;', '&'], ['&lt;', '<'], ['&gt;', '>'], ['&quot;', '"'], ['&#39;', "'"], ['&nbsp;', ' ']]);

function text(fragment: string): string {
  return fragment
    .replaceAll(/<br\s*\/?>/gu, '\n')
    .replaceAll(/<[^>]+>/gu, '')
    .replaceAll(/&[a-z]+;|&#\d+;/gu, (entity) => entities.get(entity) ?? entity)
    .replaceAll(/[ \t]+/gu, ' ')
    .replaceAll(/\s*\n\s*/gu, '\n')
    .trim();
}

function blocks(popup: string, kind: string): string[] {
  return [...popup.matchAll(new RegExp(`<div class="${kind}"[^>]*>([\\s\\S]*?)</div>`, 'gu'))].map((match) => text(match[1])).filter(Boolean);
}

// Lines every stackable item repeats, and raw stat ids poe2db prints when a stat has no translation.
const noise = [/^Размер стопки:/u, /^Максимум:/u, /^Щёлкните правой кнопкой мыши по этому объекту, а затем левой/u, /^Для разделения щёлкните/u];

function meaningful(line: string): boolean {
  return /\p{Script=Cyrillic}/u.test(line) && !noise.some((pattern) => pattern.test(line));
}

function parse(page: string): ItemDescription | undefined {
  const start = page.indexOf('<div class="newItemPopup');
  const end = page.indexOf('<div class="itemboximage">', start);
  if (start === -1 || end === -1)
    return undefined;

  const popup = page.slice(start, end);
  const ru = text(/<div class="itemName[^"]*">([\s\S]*?)<\/div>/u.exec(popup)?.[1] ?? '');
  const [kind, ...properties] = blocks(popup, 'property');
  const hint = /<div class="default fst-italic">([\s\S]*?)<\/div>/u.exec(popup)?.[1];

  return {
    ru,
    kind,
    requires: blocks(popup, 'requirements')[0],
    stats: [...properties, ...blocks(popup, 'secDescrText'), ...blocks(popup, 'implicitMod'), ...blocks(popup, 'explicitMod')].filter(meaningful),
    hint: hint ? text(hint).split('\n').filter(meaningful).join('\n') || undefined : undefined,
    flavour: blocks(popup, 'FlavourText')[0],
  };
}

// poe2db addresses items by English name with apostrophes dropped and spaces as underscores.
function pageUrl(name: string): string {
  return `https://poe2db.tw/ru/${encodeURIComponent(name.replaceAll(/['’]/gu, '').replaceAll(' ', '_'))}`;
}

async function describe(name: string): Promise<ItemDescription | undefined> {
  const response = await fetch(pageUrl(name), { headers: { 'user-agent': userAgent } });
  if (!response.ok)
    return undefined;

  return parse(await response.text());
}

const market: { quotes: { name: string }[] } = JSON.parse(await fsPromises.readFile(marketFile, 'utf8'));
// Leveled quotes such as "Thaumaturgic Flux (Level 20)" share one poe2db page.
const names = [...new Set(market.quotes.map(({ name }) => name.replace(/ \(Level \d+\)$/u, '')))].sort();
const found: Record<string, ItemDescription> = {};
const missing: string[] = [];
let next = 0;

async function worker(): Promise<void> {
  while (next < names.length) {
    const name = names[next++];
    const description = await describe(name).catch(() => undefined);
    if (description?.ru)
      found[name] = description;
    else
      missing.push(name);
  }
}

await Promise.all(Array.from({ length: parallel }, worker));
const sorted = Object.fromEntries(Object.entries(found).sort(([first], [second]) => first.localeCompare(second)));
await fsPromises.writeFile(output, JSON.stringify(sorted, undefined, 2) + '\n');
process.stdout.write(`${Object.keys(found).length} described, ${missing.length} missing${missing.length ? `: ${missing.join(', ')}` : ''}\n`);
