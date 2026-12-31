import { slug } from '#shared/catalog/slug.ts';
import { chapterUrl, collectible, readCollection, secrets, timestamp } from '../secrets.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import fsPromises from 'node:fs/promises';

test('collection retains only known obtainable items, removes duplicates and tolerates corrupt storage', () => {
  const route = collectible[0]!.id;
  assert.deepEqual(readCollection(JSON.stringify([route, 'unknown', route, null, 3])), [route]);
  assert.deepEqual(readCollection('{"broken":1}'), []);
  assert.deepEqual(readCollection('{'), []);
  assert.deepEqual(readCollection(null), []);

  for (const entry of secrets.filter(secret => secret.type !== 'route'))
    assert.deepEqual(readCollection(JSON.stringify([entry.id])), []);
});

test('verified routes have named rewards, bilingual instructions, linked evidence and shipped reward art', async () => {
  assert.equal(slug('Секреты PoE'), 'secrets');
  assert.equal(collectible.length, 4);
  assert.deepEqual(collectible.map(entry => entry.name), ['The Taming', "Hinekora's Will", 'Makoto', "Runeseeker's Call"]);
  assert.equal(new Set(secrets.map(entry => entry.id)).size, secrets.length);

  for (const entry of secrets) {
    assert.match(entry.id, /^[a-z0-9-]+$/u);
    assert.ok(entry.summary.ru && entry.summary.en);
    if (entry.seconds === undefined) {
      assert.ok(entry.checked);
    } else {
      assert.ok(entry.seconds >= 0 && entry.seconds < 343);
      assert.equal(new URL(chapterUrl(entry.seconds)).searchParams.get('t'), entry.seconds + 's');
    }

    for (const source of entry.sources)
      assert.equal(new URL(source.url).protocol, 'https:');

    if (entry.type !== 'route')
      continue;

    assert.ok(entry.steps.length >= 3 && entry.steps.every(step => step.en && step.ru));
    assert.ok(entry.sources.some(source => new URL(source.url).hostname === 'poe2db.tw'));
    assert.ok(entry.sources.some(source => new URL(source.url).hostname !== 'poe2db.tw'));
    assert.ok(entry.art);
    await fsPromises.access(new URL('../../../../public/unique-icons/' + entry.art, import.meta.url));
  }

  assert.equal(timestamp(114), '1:54');
});
