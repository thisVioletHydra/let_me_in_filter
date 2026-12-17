import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { fetchMarket, readMarket } from '#market/snapshot';
import { renderFilter } from './render.ts';
import { validateFilter } from './validate.ts';

async function writeAtomic(file: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporary, content, { flag: 'wx' });
    await fs.rename(temporary, file);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      'league': { type: 'string' },
      'market': { type: 'string' },
      'save-market': { type: 'string' },
      'output': { type: 'string', default: 'generated/let_me_in.filter' },
      'help': { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log('pnpm filter [--league NAME | --market SNAPSHOT.json] [--save-market SNAPSHOT.json] [--output FILE.filter]');

    return;
  }
  if (values.market !== undefined && values.league !== undefined)
    throw new Error('Choose --market or --league');

  const output = path.resolve(values.output);
  const snapshotOption = values['save-market'];
  const snapshot = snapshotOption === undefined ? undefined : path.resolve(snapshotOption);
  const source = values.market === undefined ? undefined : path.resolve(values.market);
  if (output === source || output === snapshot || (source !== undefined && source === snapshot)) {
    throw new Error('Filter and market snapshot paths must be different');
  }

  const start = performance.now();
  const [market, fallback] = await Promise.all([
    source !== undefined ? fs.readFile(source, 'utf8').then((data) => readMarket(JSON.parse(data))) : fetchMarket(values.league),
    fs.readFile(new URL('./originFilter.filter', import.meta.url), 'utf8'),
  ]);
  const renderStart = performance.now();
  const { filter, items } = renderFilter(market, fallback);
  const problem = validateFilter(filter);
  if (problem !== undefined)
    throw new Error(problem);
  const renderMs = performance.now() - renderStart;
  if (snapshot !== undefined)
    await writeAtomic(snapshot, `${JSON.stringify(market, null, 2)}\n`);
  await writeAtomic(output, filter);
  console.log(`${market.league} | ${items} market entries | snapshot ${market.fetchedAt}`);
  console.log(`${output} | render ${renderMs.toFixed(1)} ms | total ${(performance.now() - start).toFixed(0)} ms`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
