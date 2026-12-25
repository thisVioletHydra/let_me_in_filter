import { pools, readJewel } from '../../studio/rings/affinity.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const sample = "Rarity: Unique\nPale Sovereign's Demand\nDiamond\nJewel\nItem Level: 82\nGrants Lesser Leadership Affinity\nGrants Moderate Subdual Affinity";

test('reads the two-line jewel and optional greater affinity', () => {
  assert.deepEqual(readJewel(sample).names, ['Lesser Leadership Affinity', 'Moderate Subdual Affinity', '']);
  assert.equal(readJewel(sample + '\nGrants Greater Leadership Affinity').names?.[2], 'Greater Leadership Affinity');
  assert.ok(readJewel(sample + '\nGrants Lesser Impact Affinity').error);
  assert.ok(readJewel(sample + '\nGrants Greater Unknown Affinity').error);
  assert.ok(readJewel('Grip of Kulemak').error);
});

test('all affinity thresholds have descriptions', () => {
  assert.deepEqual(pools.map(pool => pool.length), [19, 59, 19]);

  for (const [index, pool] of pools.entries()) {
    for (const item of pool) {
      assert.equal(item.effects.length, 3 + index * 2);
      assert.ok(item.effects.every(effect => /[а-я]/iu.test(effect)));
    }
  }
});

test('ranks all pairs and triples for every build and keeps market samples separate', async () => {
  const { builds, marketMatch, rank, offerCount } = await import('../../studio/rings/affinity-ranking.ts');

  assert.equal(offerCount, 60);

  for (const build of builds) {
    const pairs = rank(build, false);
    const triples = rank(build, true);

    assert.equal(pairs.length, 1121);
    assert.equal(triples.length, 21299);
    assert.equal(pairs[0].score, 70);
    assert.equal(triples[0].score, 100);
    assert.equal(marketMatch(triples[0].items), undefined);

    for (const [index, names] of build.priority.entries()) {
      for (const name of names)
        assert.ok(pools[index].some(item => item.name.split(' ')[1] === name), name);
    }
  }

  const example = rank(builds[0], false).find(row => row.items[0].name.includes('Leadership') && row.items[1].name.includes('Subdual'));

  assert.ok(example);
  assert.equal(marketMatch(example.items)?.median, 18);
});
