import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import { findBases, offered } from '../base-list.ts';
import data from '../data/craft-sim.json' with { type: 'json' };

void nodeTest('runeforged copies are not offered and every class still has bases', () => {
  const list = offered(data.bases);

  assert.ok(list.every(base => !/^Rune(?:forged|mastered) /u.test(base.name)));
  assert.equal(new Set(list.map(base => base.cls)).size, new Set(data.bases.map(base => base.cls)).size);
});

void nodeTest('base search matches implicit text in both languages', () => {
  for (const query of ['additional projectile', 'дополнительный снаряд'])
    assert.ok(findBases(data.bases, query).some(base => base.name === 'Runeforged Dualstring Bow'));
});
