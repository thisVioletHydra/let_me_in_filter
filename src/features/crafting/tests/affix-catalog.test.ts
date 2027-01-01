import type { CraftData } from '../sim/data.ts';

import { affixKey, affixPoolSignature } from '../sim/affix-identity.ts';
import { affixName } from '../sim/affix-names.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };
import metadata from '../data/craft-affixes.json' with { type: 'json' };

void test('affix metadata is aligned with the exact simulator pool and has no conflicting identities', () => {
  const pool = (data as unknown as CraftData).mods;
  assert.equal(metadata.names.length, pool.length);
  assert.equal(affixPoolSignature(pool), metadata.poolSignature);
  const identities = new Map<string, string>();

  for (const [index, mod] of pool.entries()) {
    const name = metadata.names[index] ?? '';
    const key = affixKey(mod);
    assert.equal(identities.get(key) ?? name, name, key);
    identities.set(key, name);
    assert.equal(affixName(mod), name, key);
  }
});
