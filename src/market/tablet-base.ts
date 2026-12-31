// The price of an ordinary tablet of each type, refreshed with the site. The hot list multiplies it by the frozen multiplier.
// A failure only logs: the site keeps the prices stored in tablet-top.json.
import { isRecord } from './is-record.ts';

import fsPromises from 'node:fs/promises';

const address = 'https://poe.ninja/poe2/api/economy/stash/current/item/overview?league=Conquerors%20of%20Wraeclast&type=PrecursorTablets';

function isAnswer(body: unknown): body is { lines: unknown[], core: { rates: Record<string, unknown> } } {
  return isRecord(body) && Array.isArray(body.lines) && isRecord(body.core) && isRecord(body.core.rates);
}

try {
  const response = await fetch(address, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);

  const body: unknown = await response.json();
  if (!isAnswer(body))
    throw new Error('unexpected answer');

  // A rare tablet has thousands of listings for every type, the other rarities sometimes only a few.
  const divine = Object.fromEntries(body.lines.flatMap(line => isRecord(line) && line.variant === 'Rare' && Number(line.listingCount) >= 100 && Number(line.primaryValue) > 0
    ? [[String(line.baseType), Number(line.primaryValue)]]
    : []));
  const chaos = Number(body.core.rates.chaos);
  if (Object.keys(divine).length === 0 || !(chaos > 0)) throw new Error('no usable prices');

  await fsPromises.writeFile('pages-data/tablet-base.json', JSON.stringify({ chaos, divine }) + '\n');
  console.log(`Tablet base prices: ${Object.keys(divine).length} types.`);
} catch (error) {
  console.warn('Tablet base prices were not refreshed:', error instanceof Error ? error.message : error);
}
