import { request } from './snapshot.ts';

import fsPromises from 'node:fs/promises';
import process from 'node:process';

const categories = {
  UniqueWeapons: 'Оружие',
  UniqueArmours: 'Броня',
  UniqueAccessories: 'Украшения',
  UniqueFlasks: 'Флаконы',
  UniqueCharms: 'Обереги',
  UniqueJewels: 'Самоцветы',
  UniqueSanctumRelics: 'Реликвии',
  UniqueTablets: 'Скрижали',
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function modifiers(value: unknown): string[] {
  if (!Array.isArray(value))
    return [];

  return value.flatMap((mod) => {
    if (!record(mod) || typeof mod.text !== 'string')
      return [];

    return [mod.text.replace(/\[(?:[^\]|]+\|)?([^\]]+)\]/gu, '$1')];
  });
}

function parseItem(line: unknown, category: string) {
  if (!record(line) || typeof line.name !== 'string' || typeof line.baseType !== 'string')
    throw new Error(`Invalid unique in ${category}: ${JSON.stringify(line).slice(0, 150)}`);

  if (typeof line.primaryValue !== 'number' || typeof line.listingCount !== 'number')
    throw new Error(`Invalid price for ${line.name}`);

  const trend = record(line.sparkLine) ? line.sparkLine : {};
  const samples = Array.isArray(trend.data) ? trend.data.map((point) => typeof point === 'number' ? point : null) : [];
  const change = typeof trend.totalChange === 'number' && samples.filter((point) => point !== null).length > 1
    ? trend.totalChange
    : null;

  return {
    category,
    name: line.name,
    base: line.baseType,
    variant: typeof line.variant === 'string' ? line.variant : '',
    icon: typeof line.icon === 'string' && line.icon.startsWith('https://') ? line.icon : '',
    price: line.primaryValue,
    listings: line.listingCount,
    change,
    samples,
    mods: [...modifiers(line.implicitModifiers), ...modifiers(line.explicitModifiers)],
  };
}

async function updateUniques(): Promise<void> {
  const leagues = await request('leagues');
  const league: unknown = Array.isArray(leagues) ? leagues[0]?.id : undefined;
  if (typeof league !== 'string')
    throw new Error('Missing PoE 2 league');

  const items = [];

  for (const [type, category] of Object.entries(categories)) {
    const data = await request('stash/current/item/overview', new URLSearchParams({ league, type }));
    if (!record(data) || !record(data.core) || data.core.primary !== 'divine')
      throw new Error(`Unexpected reference currency for ${type}`);

    if (!Array.isArray(data.lines) || data.lines.length === 0)
      throw new Error(`Missing items for ${type}`);

    items.push(...data.lines.map((line) => parseItem(line, category)));
    console.log(category, data.lines.length);
  }

  const file = 'src/data/uniques.json';
  const snapshot = { league, fetchedAt: new Date().toISOString(), items };
  const temporary = `${file}.${process.pid}.tmp`;
  await fsPromises.writeFile(temporary, JSON.stringify(snapshot) + '\n');
  await fsPromises.rename(temporary, file);
  console.log(league, items.length);
}

await updateUniques();
