import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import { findBases, rankBases, strongBases } from '../../components/crafting/base-list.ts';
import data from '../../data/craft-sim.json' with { type: 'json' };

void nodeTest('every class keeps bases with implicits in the initial selection', () => {
  for (const bases of Map.groupBy(data.bases, base => base.cls).values()) {
    const shown = new Set(strongBases(rankBases(bases, []), []));

    for (const base of bases) {
      if (base.implicits.length > 0)
        assert.ok(shown.has(base), base.name);
    }
  }
});

void nodeTest('base search matches implicit text in both languages', () => {
  for (const query of ['additional projectile', 'дополнительный снаряд'])
    assert.ok(findBases(data.bases, query).some(base => base.name === 'Runeforged Dualstring Bow'));
});
