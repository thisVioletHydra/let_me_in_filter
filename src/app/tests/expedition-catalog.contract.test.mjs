import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const bytes = await fsPromises.readFile(new URL('../../../pages-data/expedition-runes.json', import.meta.url));

test('Expedition hot-data catalog is compatible, bounded and unambiguous', () => {
  assert.ok(bytes.length <= 256 * 1024);
  const catalog = JSON.parse(bytes.toString('utf8'));
  assert.deepEqual(Object.keys(catalog).sort(), ['recipes', 'revision', 'rows', 'schema', 'templateSet'].sort());
  assert.equal(catalog.schema, 1);
  assert.equal(catalog.templateSet, 'glyph28-292976255052d1fd');
  assert.ok(Number.isInteger(catalog.revision) && catalog.revision >= 1 && catalog.revision <= 2147483647);
  assert.ok(catalog.rows >= 1 && catalog.rows <= 2048);
  assert.equal(catalog.rows, catalog.recipes.length);
  const used = new Set();

  for (const row of catalog.recipes) {
    assert.equal(row.length, 3);
    const [ids, name, amount] = row;
    assert.ok(Array.isArray(ids) && ids.length >= 2 && ids.length <= 10);
    assert.ok(ids.every(id => Number.isInteger(id) && id >= 0 && id < 33));
    const key = ids.join(',');
    assert.ok(used.has(key) === false, 'Duplicate rune combination: ' + key);
    used.add(key);
    assert.ok(typeof name === 'string' && name.trim() === name && name.length <= 96 && /[A-Za-z0-9]/u.test(name) && /^[A-Za-z0-9 '\-(),:]+$/u.test(name));
    assert.ok(Number.isInteger(amount) && amount >= 1 && amount <= 1000);
  }
});
