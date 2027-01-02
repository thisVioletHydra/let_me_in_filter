import { craftData, parseItem } from '../sim/index.ts';
import { cultivatedUniques, previewArchitect, previewCultivation } from '../sim/vaal-unique-lab.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';

function specimen(status = 'Corrupted', name = 'The Flesh Poppet') {
  const item = parseItem(craftData, `Rarity: Unique\n${name}\nVicious Talisman\n--------\nItem Level: 80\n--------\n90% increased Physical Damage\n--------\n${status}`);
  assert.ok(typeof item !== 'string');

  return item.item;
}

void nodeTest('specific pool for Poppet, not all possible cultivated modifiers', () => {
  const entries = cultivatedUniques.filter(entry => entry.name === 'The Flesh Poppet');
  assert.equal(entries.length, 1);
  const { outcomes } = entries[0]!;
  assert.ok(outcomes.some(line => line.includes('Physical Damage')));
  assert.ok(outcomes.some(line => line.includes('Critical Hit Chance')));
  assert.ok(outcomes.some(line => line.includes('Extra Fire Damage')));
  assert.ok(!outcomes.some(line => line.includes('Mana before Life')));
  assert.equal(new Set(outcomes).size, outcomes.length);
});

void nodeTest('preview accepts a verified Poppet outcome, never applies it or consumes anything', () => {
  const item = specimen();
  const before = structuredClone(item);
  const selected = cultivatedUniques.find(entry => entry.name === 'The Flesh Poppet')!.outcomes[0]!;
  const result = previewCultivation(item, selected);
  assert.equal(result.ok, true, result.message);
  assert.equal(result.outcome, selected);
  assert.deepEqual(item, before);
  assert.equal(previewCultivation(item, 'made up outcome').ok, false);

  for (const inactive of [specimen(''), { ...item, mirrored: true }, { ...item, twiceCorrupted: true }, specimen('Corrupted', 'Not a known Vaal unique')])
    assert.equal(previewCultivation(inactive, selected).ok, false);
});

void nodeTest('explicit Architect scenarios on once-corrupted loot: both outcomes are previews, not actual destructive rolls', () => {
  const item = specimen();
  const before = structuredClone(item);

  for (const branch of ['survived', 'destroyed'] as const) {
    const result = previewArchitect(item, branch);
    assert.ok(result.ok, result.message);
    assert.deepEqual(item, before);

    for (const inactive of [specimen(''), { ...item, mirrored: true }, { ...item, twiceCorrupted: true }])
      assert.equal(previewArchitect(inactive, branch).ok, false);
  }
});

void nodeTest('retired mana-scaling Rathpith modifiers from before 1.0 cannot re-enter the selectable pool', () => {
  // GGG's 1.0.0 notes explicitly removed both. Some external tables still list them.
  const rathpith = cultivatedUniques.find(entry => entry.name === 'Rathpith Globe');
  assert.doesNotMatch(rathpith?.outcomes.join('\n') ?? '', /(?:critical hit chance|spell damage|increased damage) per 100 maximum mana/iu);
});
