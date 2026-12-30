import fsPromises from 'node:fs/promises';
import process from 'node:process';

// Russian base and class names from poe2db, so an item copied from a Russian client matches the English filter.
const output = new URL('../shared/data/base-names.ru.json', import.meta.url);
const userAgent = 'let_me_in_filter (https://github.com/thisVioletHydra/let_me_in_filter)';
const classes = [
  'Amulets',
  'Belts',
  'Body Armours',
  'Boots',
  'Bows',
  'Bucklers',
  'Charms',
  'Claws',
  'Crest Shields',
  'Crossbows',
  'Daggers',
  'Flails',
  'Foci',
  'Gloves',
  'Helmets',
  'Jewels',
  'Life Flasks',
  'Mana Flasks',
  'One Hand Axes',
  'One Hand Maces',
  'One Hand Swords',
  'Quarterstaves',
  'Quivers',
  'Relics',
  'Rings',
  'Sceptres',
  'Spears',
  'Staves',
  'Tablet',
  'Talismans',
  'Targes',
  'Tower Shields',
  'Traps',
  'Two Hand Axes',
  'Two Hand Maces',
  'Two Hand Swords',
  'Wands',
  'Waystones',
];

async function page(language: 'us' | 'ru', itemClass: string) {
  const response = await fetch(`https://poe2db.tw/${language}/${itemClass.replaceAll(' ', '_')}`, { headers: { 'user-agent': userAgent } });
  if (!response.ok)
    throw new Error(`${language} ${itemClass}: HTTP ${response.status}`);

  const html = await response.text();
  const bases = new Map([...html.matchAll(/<a class="whiteitem[^"]*"[^>]*href="([^"]+)">([^<]+)<\/a>/gu)]
    .map((match) => [match[1], match[2].replaceAll('&#39;', "'").replaceAll('&amp;', '&').trim()]));

  return { title: /<title>(.*?) - PoE2DB/u.exec(html)?.[1] ?? '', bases };
}

const classNames: Record<string, string> = {};
// Currency, runes and other materials already have Russian names in the item descriptions.
const described: Record<string, { ru: string }> = JSON.parse(await fsPromises.readFile(new URL('../shared/data/item-descriptions.ru.json', import.meta.url), 'utf8'));
const baseNames: Record<string, string> = Object.fromEntries(Object.entries(described).map(([name, { ru }]) => [ru.toLowerCase(), name]));

for (const itemClass of classes) {
  const [english, russian] = await Promise.all([page('us', itemClass), page('ru', itemClass)]);
  if (russian.title)
    classNames[russian.title.toLowerCase()] = itemClass;

  for (const [slug, name] of russian.bases) {
    const original = english.bases.get(slug);
    if (original && /\p{Script=Cyrillic}/u.test(name))
      baseNames[name.toLowerCase()] = original;
  }

  process.stdout.write(`${itemClass} · ${russian.title} · ${russian.bases.size}\n`);
}

await fsPromises.writeFile(output, JSON.stringify({ classes: classNames, bases: baseNames }, undefined, 2) + '\n');
process.stdout.write(`${Object.keys(baseNames).length} bases\n`);
