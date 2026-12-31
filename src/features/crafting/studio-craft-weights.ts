// `pnpm studio:craft-weights` refreshes the approximate modifier weights from PoE2DB after a patch.
// PoE2DB content is CC BY-NC-SA 3.0, and the written file keeps that licence.
import type { CraftData } from './sim/data.ts';

import { weightKey, weightPage } from './sim/weights.ts';

import fsPromises from 'node:fs/promises';

type Row = { ModGenerationTypeID: string, ModFamilyList: string[], Level: string, str: string, DropChance: number | string };

const data = JSON.parse(await fsPromises.readFile('src/features/crafting/data/craft-sim.json', 'utf8')) as CraftData;
const plain = (html: string) => html.replace(/<br\s*\/?>/gu, '\n').replace(/<span class=["']ndash["']>[^<]*<\/span>/gu, '—').replace(/<[^>]+>/gu, '');
const pages: Record<string, Record<string, number>> = {};

for (const page of [...new Set(data.bases.map(weightPage))].sort()) {
  const response = await fetch(`https://poe2db.tw/us/${page}`);
  const html = await response.text();
  const start = html.indexOf('new ModsView(');
  if (!response.ok || start < 0) {
    console.log(`${page}: no modifier table (${response.status})`);
    continue;
  }
  const json = html.slice(start + 'new ModsView('.length, html.indexOf('</script>', start));
  const rows = (JSON.parse(json.slice(0, json.indexOf('});') + 1)) as { normal: Row[] }).normal;
  pages[page] = Object.fromEntries(rows.map(row => [weightKey(row.ModGenerationTypeID === '1' ? 'p' : 's', row.ModFamilyList[0] ?? '', Number(row.Level), plain(row.str)), Number(row.DropChance)]));
  console.log(`${page}: ${rows.length}`);
  // One page at a time, without hurrying the site.
  await new Promise(resolve => setTimeout(resolve, 1000));
}

const checked = new Date().toISOString().slice(0, 10);
await fsPromises.writeFile('src/features/crafting/data/craft-weights.json', `${JSON.stringify({ checked, source: 'https://poe2db.tw/us/Modifiers', license: 'CC BY-NC-SA 3.0', pages })}\n`);
