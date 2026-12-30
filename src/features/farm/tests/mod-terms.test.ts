import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('every {{stat}} in the strategies has a Russian translation', async () => {
  const read = (path: string) => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
  const terms = JSON.parse(await read('../../../shared/data/mod-terms.json')) as Record<string, string>;
  const used = [...(await read('../data/farm-strategies.json')).matchAll(/\{\{(.+?)\}\}/gu)].map(([, key]) => key as string);

  assert.ok(used.length > 0);
  assert.deepEqual(used.filter(key => !terms[key]), []);
});
