import type { CraftData } from '../sim/data.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';
import { parseItem } from '../sim/paste.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;

// https://poe2db.tw/us/Socket-bound_Augments — permanent and specific to the occupied slot.
void nodeTest('a non-morph Legacy rune seals its own socket, but adjacent ordinary sockets remain replaceable', () => {
  const item = { ...newItem(data.bases.find(base => base.name === 'Rusted Cuirass')!, 82), sockets: [null, null] as (string | null)[] };
  const bound = apply(data, item, 'Legacy of Bramblejack', [], Math.random, 0);

  assert.ok(bound.ok);
  const plain = apply(data, bound.item, 'Iron Rune', [], Math.random, 1);

  assert.ok(plain.ok);
  const refused = apply(data, plain.item, 'Glacial Rune', [], Math.random, 0);

  assert.equal(refused.ok, false);
  assert.deepEqual(refused.item, plain.item);
  assert.deepEqual(refused.used, []);
  const changed = apply(data, plain.item, 'Glacial Rune', [], Math.random, 1);

  assert.ok(changed.ok);
  assert.deepEqual(changed.item.sockets, ['Legacy of Bramblejack', 'Glacial Rune']);
});

void nodeTest('a pasted Atziri soul core stays sealed after import and cannot be replaced', () => {
  const helmet = data.bases.find(base => base.cls === 'Helmet')!;
  const pasted = parseItem(data, `Item Class: Helmets
Rarity: Rare
Test helmet
${helmet.name}
--------
Item Level: 82
--------
Corrupting will always result in change (rune)
1% increased Spirit for each Corrupted Item Equipped (rune)`);

  assert.ok(pasted);
  assert.ok(typeof pasted !== 'string');
  assert.ok(pasted.item.sockets.includes("Atziri's Soul Core of Devotion"));
  const index = pasted.item.sockets.indexOf("Atziri's Soul Core of Devotion");
  const result = apply(data, pasted.item, 'Iron Rune', [], Math.random, index);

  assert.equal(result.ok, false);
  assert.deepEqual(result.item, pasted.item);
  assert.deepEqual(result.used, []);
});
