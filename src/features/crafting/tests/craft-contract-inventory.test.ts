import { checkCraft } from '../../../../tools/poe-craft/check.ts';
import { legacyInventory } from '../sim/craft-contract-legacy.ts';
import { craftContracts, craftData, currencyReference, omenGroups } from '../sim/index.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';

test('all workshop currency names have an explicit contract classification; new names may not disappear from the map', () => {
  const inventory = new Set([
    ...consumables.orbs.flatMap(id => [id, 'Greater ' + id, 'Perfect ' + id]),
    ...consumables.orbsSingle,
    ...consumables.league,
    "Artificer's Orb",
    ...[consumables.quality, consumables.catalysts, consumables.infusers, consumables.forge, consumables.flux, consumables.vials, currencyReference].flatMap(x => Object.keys(x)),
    ...Object.keys(consumables.bones).flatMap(kind => ['Ancient ', 'Gnawed ', 'Preserved '].map(age => age + kind)),
    ...craftData.essences.map(v => v.name),
    ...omenGroups.flatMap(g => g.list.map(v => v.name)),
  ]);
  assert.deepEqual(new Set(craftContracts.map(v => v.id)), inventory);
  assert.equal(craftContracts.length, inventory.size);

  for (const c of craftContracts.filter(v => v.status !== 'legacy')) {
    assert.ok(c.sources.length && c.sources.every(url => url.startsWith('https://')), c.id);
    assert.ok(c.patch && c.effects.length, c.id);
    if (c.status === 'guarded') assert.ok(c.requires.length, c.id);
  }
});

// It is fine to promote a grandfathered action. The snapshot remains untouched when doing so.
// A new action cannot silently opt out of both behavioral cases by classifying itself as legacy.
test('migration backlog cannot expand to bypass independent contract fixtures', () => {
  assert.equal(crypto.createHash('sha256').update(Object.values(legacyInventory).flat().sort().join('\n')).digest('hex'), '55cfaba9174da368f2bfcf98e235c411b44997449ce5744e46bb5a91b015a047');
});

test('AI verdict distinguishes reference-only from impossible in game', () => {
  const route = checkCraft(craftData, 'Ruby Ring', 82, [{ use: "Architect's Orb" }, { use: 'Exalted Orb' }]);
  assert.deepEqual(route.map(step => step.verdict), ['unsupported', 'skipped']);
  assert.match(route[0]!.reasons.join(' '), /Только справка/u);
});
