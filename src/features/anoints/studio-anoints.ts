import fsPromises from 'node:fs/promises';
import process from 'node:process';
import buffer from 'node:buffer';

// Instilling recipes, amulets and their pictures from PoE2DB: `pnpm studio:anoints` once per patch.
const output = new URL('./data/anointments.json', import.meta.url);
const icons = new URL('../../../public/anoint-icons/', import.meta.url);
const userAgent = 'let_me_in_filter (https://github.com/thisVioletHydra/let_me_in_filter)';

type Card = { slug: string, name: string, icon: string, lines: string[], mix: string[], base?: string };

async function download(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { 'user-agent': userAgent }, signal: AbortSignal.timeout(60_000) });
  if (!response.ok)
    throw new Error(`${url}: HTTP ${response.status}`);

  return response;
}

function text(html: string): string {
  return html.replaceAll(/<br\s*\/?>/gu, '\n').replaceAll(/<[^>]+>/gu, '')
    .replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
    .trim();
}

// The page is a row of sections; each section is a grid of cards.
function sections(html: string): { title: string, cards: string[] }[] {
  return html.split(/<h5[^>]*>/u).slice(1).map((part) => ({
    title: text(part.slice(0, part.indexOf('</h5>'))),
    cards: part.split('<div class="col">').slice(1),
  }));
}

function card(html: string): Card {
  const link = /<a class="(?:PassiveSkills|whiteitem[^"]*|BlightCraftingItems|item_currency[^"]*)"[^>]*href="([^"]+)">([^<]+)<\/a>/u.exec(html);
  const unique = /href="\/(?:us|ru)\/([^"]+)"><span class="uniqueName">([^<]+)<\/span> <span class="uniqueTypeLine">([^<]+)<\/span>/u.exec(html);
  const icon = /<img[^>]+src="(https:\/\/cdn\.poe2db\.tw\/image\/[^"]+\.webp)"/u.exec(html)?.[1] ?? '';
  const lines = [...html.matchAll(/<div class="implicitMod">(.*?)<\/div>/gsu)].map((match) => text(match[1]).replaceAll('—', '-')).filter(Boolean);
  const mix = [...html.matchAll(/<a class="BlightCraftingItems" href="([^"]+)"/gu)].map((match) => match[1]);
  if (unique)
    return { slug: unique[1], name: text(unique[2]), base: text(unique[3]), icon, lines, mix };

  return { slug: link?.[1] ?? '', name: text(link?.[2] ?? ''), icon, lines, mix };
}

async function page(language: 'us' | 'ru', name: string): Promise<string> {
  return (await download(`https://poe2db.tw/${language}/${name}`)).text();
}

async function save(url: string): Promise<string> {
  const file = url.slice(url.lastIndexOf('/Art/') + 5).replaceAll('/', '_');
  try {
    await fsPromises.access(new URL(file, icons));
  } catch {
    const bytes = buffer.Buffer.from(await (await download(url)).arrayBuffer());
    if (bytes.toString('ascii', 8, 12) !== 'WEBP')
      throw new Error(`Not a webp picture: ${url}`);

    await fsPromises.writeFile(new URL(file, icons), bytes);
  }

  return file;
}

const [english, russian, amuletsEnglish, amuletsRussian] = await Promise.all([
  page('us', 'Liquid_Emotions'),
  page('ru', 'Liquid_Emotions'),
  page('us', 'Amulets'),
  page('ru', 'Amulets'),
]);
const russianCards = new Map([russian, amuletsRussian].flatMap((html) => sections(html).flatMap(({ cards }) => cards.map(card))).filter((entry) => entry.slug).map((entry) => [entry.slug, entry]));

// Emotion cards put a small picture inside the name link, so they are read separately.
function emotionNames(html: string): Map<string, { name: string, icon: string }> {
  return new Map(sections(html)[0].cards.flatMap((entry) => {
    const name = /<a class="item_currency[^"]*"[^>]*href="([^"]+)"><img[^>]+height="16"[^>]*\/>([^<]+)<\/a>/u.exec(entry);
    const icon = /src="(https:\/\/cdn\.poe2db\.tw\/image\/[^"]+\.webp)"/u.exec(entry)?.[1];

    return name && icon ? [[name[1], { name: text(name[2]), icon }] as const] : [];
  }));
}

const names = emotionNames(english);
const namesRussian = emotionNames(russian);
const recipes = new Map<string, Card>();

for (const section of sections(english).filter(({ title }) => title.includes('Passives'))) {
  for (const entry of section.cards.map(card)) {
    if (entry.mix.length === 3)
      recipes.set(entry.mix.join(), entry);
  }
}

// Only the emotions that take part in an amulet recipe, in the order the game ranks them.
const used = new Set([...recipes.values()].flatMap((entry) => entry.mix));
const emotions = [...names.keys()].filter((slug) => used.has(slug));
if (recipes.size < 900 || emotions.length !== used.size)
  throw new Error(`PoE2DB page changed: ${recipes.size} recipes, ${emotions.length}/${used.size} emotions`);

await fsPromises.mkdir(icons, { recursive: true });

const amulets = sections(amuletsEnglish).filter(({ title }) => /^Amulets (?:Item|Unique) /u.test(title)).flatMap(({ cards }) => cards.map(card)).filter((entry) => entry.slug);
const data = {
  emotions: [] as { name: string, ru: string, icon: string }[],
  passives: [] as { name: string, ru: string, icon: string, stats: string[], statsRu: string[], mix: number[] }[],
  amulets: [] as { name: string, ru: string, icon: string, base?: string, mods: string[], modsRu: string[] }[],
};

for (const slug of emotions) {
  const entry = names.get(slug)!;
  data.emotions.push({ name: entry.name, ru: namesRussian.get(slug)?.name ?? '', icon: await save(entry.icon) });
}

for (const entry of recipes.values()) {
  const other = russianCards.get(entry.slug);
  data.passives.push({ name: entry.name, ru: other?.name ?? '', icon: await save(entry.icon), stats: entry.lines, statsRu: other?.lines ?? [], mix: entry.mix.map((slug) => emotions.indexOf(slug)) });
}

for (const entry of amulets) {
  const other = russianCards.get(entry.slug);
  data.amulets.push({ name: entry.name, ru: other?.name ?? '', icon: await save(entry.icon), base: entry.base, mods: entry.lines, modsRu: other?.lines ?? [] });
}

// Some bases are listed once per variant; one is enough to choose an amulet.
data.amulets = data.amulets.filter((entry, index) => data.amulets.findIndex((other) => other.name === entry.name) === index);
data.passives.sort((first, second) => first.name.localeCompare(second.name));
// One record per line keeps the diff of a patch readable.
const list = (entries: object[]) => `[\n${entries.map((entry) => JSON.stringify(entry)).join(',\n')}\n]`;
await fsPromises.writeFile(output, `{\n"checked": "${new Date().toISOString().slice(0, 10)}",\n"emotions": ${list(data.emotions)},\n"passives": ${list(data.passives)},\n"amulets": ${list(data.amulets)}\n}\n`);
process.stdout.write(`${data.emotions.length} emotions, ${data.passives.length} passives, ${data.amulets.length} amulets\n`);
