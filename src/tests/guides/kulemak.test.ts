import { model, mods } from '../../studio/rings/kulemak.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('rank all Kulemak combinations and complete pinned sets without duplicates', () => {
  const engine = model(-1, [1, 1, 1, 1]);
  assert.equal(new Set(mods.map(mod => mod.id)).size, 60);
  const counts = [487635, 32509, 1653, 57, 1];

  for (const [size, count] of counts.entries()) {
    const picks = mods.slice(0, size);
    const result = engine.rank(picks);
    assert.equal(result.count, count);
    assert.equal(result.best.length, Math.min(count, 5));

    for (const row of result.best) {
      assert.equal(new Set(row.items).size, 4);
      assert.ok(picks.every(mod => row.items.includes(mod)));
      assert.equal(engine.score(row.items), Math.round(row.value * 10) / 10);
    }
  }
});

test('Kurgal holds explosions and changing demand affects score', () => {
  const explosion = mods.filter(mod => mod.id === 33);
  assert.equal(explosion[0].lich, 'Каргал');
  const clear = model(0, [9, 1, 1, 1]);
  assert.ok(clear.score(explosion) > model(0, [1, 1, 1, 9]).score(explosion));
  assert.ok(clear.rank([]).best[0].items.includes(explosion[0]));
});
