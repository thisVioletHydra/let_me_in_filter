import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import nodeTest from 'node:test';

// What the person reads comes from game exports: no HTML code, markup or unfilled placeholder may pass.
const broken = /&(?:[a-z]+|#\d+);|<[^>]*>|[[\]{}]|\b(\w+ of) \1\b/iu;

function strings(value: unknown, found: string[] = []): string[] {
  if (typeof value === 'string')
    found.push(value);
  else if (value !== null && typeof value === 'object')
    for (const entry of Object.values(value))
      strings(entry, found);

  return found;
}

void nodeTest('no text of the craft database carries a code or a placeholder', async () => {
  const folder = 'src/features/crafting/data';

  for (const file of (await fsPromises.readdir(folder)).filter(name => name.endsWith('.json'))) {
    const texts = strings(JSON.parse(await fsPromises.readFile(`${folder}/${file}`, 'utf8')));
    assert.deepEqual(texts.filter(text => broken.test(text) && !text.startsWith('http')), [], file);
  }
});
