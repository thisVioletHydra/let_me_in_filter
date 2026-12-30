import { fetchMarket, keepMissing, readMarket } from '#market/snapshot.ts';
import { publishFilter } from './render/publish.ts';
import { validateFilter } from './validation/validate.ts';

import crypto from 'node:crypto';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import util from 'node:util';

async function writeAtomic(file: string, content: string): Promise<void> {
  await fsPromises.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    await fsPromises.writeFile(temporary, content, { flag: 'wx' });
    await fsPromises.rename(temporary, file);
  } finally {
    await fsPromises.rm(temporary, { force: true });
  }
}

// Fresh quotes, backed by the committed snapshot for items missing from today's market.
async function fetchPublished(league?: string) {
  const published = new URL('../../pages-data/market.json', import.meta.url);
  const [market, previous] = await Promise.all([fetchMarket(league), fsPromises.readFile(published, 'utf8')]);

  return keepMissing(market, readMarket(JSON.parse(previous)));
}

async function main(): Promise<void> {
  const { values } = util.parseArgs({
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
  const duplicateMarketPath = source !== undefined && source === snapshot;
  if (output === source || output === snapshot || duplicateMarketPath) {
    throw new Error('Filter and market snapshot paths must be different');
  }

  const start = performance.now();
  const [market, fallback] = await Promise.all([
    source === undefined ? fetchPublished(values.league) : fsPromises.readFile(source, 'utf8').then((data) => readMarket(JSON.parse(data))),
    fsPromises.readFile(new URL('./data/originFilter.filter', import.meta.url), 'utf8'),
  ]);
  const renderStart = performance.now();
  const { filter: renderedFilter, items } = publishFilter(market, fallback);
  const problem = validateFilter(renderedFilter);
  if (problem !== undefined)
    throw new Error(problem);

  const renderMs = performance.now() - renderStart;
  if (snapshot !== undefined)
    await writeAtomic(snapshot, `${JSON.stringify(market, null, 2)}\n`);

  await writeAtomic(output, renderedFilter);
  console.log(`${market.league} | ${items} market entries | snapshot ${market.fetchedAt}`);
  console.log(`${output} | render ${renderMs.toFixed(1)} ms | total ${(performance.now() - start).toFixed(0)} ms`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
