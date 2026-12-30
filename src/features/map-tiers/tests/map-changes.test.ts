import type { Drop } from '../../../shared/studio/drop-preview.ts';

import { previewDrop } from '../../../shared/studio/drop-preview.ts';
import { groupTarget, moveMapChange, saveMapChanges, setMapChange, useMapChangesStore, withMapChanges } from '../map-changes.ts';
import { parseFilter, writeFilter } from '../../../filter/core/studio.ts';
import { validateFilter } from '../../../filter/validation/validate.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { setItem: () => undefined, getItem: () => null } });

const source = [
  'Show # Market tier E\nBaseType == "Exalted Orb" "Other"\nAreaLevel < 76\nSetFontSize 40',
  'Hide # Progression: Market tier E\nBaseType == "Exalted Orb" "Other"\nAreaLevel >= 76',
  'Hide\nClass == "Waystones"\nWaystoneTier <= 12\nAreaLevel >= 78',
].join('\n\n');
const drop = (base: string, areaLevel: number): Drop => ({ base, areaLevel, itemClass: 'Stackable Currency', rarity: 'Normal', itemLevel: 80, stack: 1, gemLevel: 0, waystoneTier: 0, unidentifiedItemTier: 0, quality: 0, sockets: 0, identified: true });
const hidden = (base: string, level: number): boolean => previewDrop(withMapChanges(parseFilter(source)).rules, drop(base, level)).rule.header.startsWith('Hide');

await test('shows one item of a group at every level and keeps its looks', () => {
  saveMapChanges([{ target: 'Exalted Orb', kind: 'item', gemLevels: [], label: 'Exalted Orb' }]);
  assert.equal(hidden('Exalted Orb', 80), false);
  assert.equal(hidden('Other', 80), true);
  const output = writeFilter(withMapChanges(parseFilter(source)));
  assert.equal(validateFilter(output), undefined);
  assert.match(output, /BaseType == "Exalted Orb"\nSetFontSize 40/u);
  assert.equal(writeFilter(withMapChanges(parseFilter(output))), output);
});

await test('hides an item from the chosen level, in either direction', () => {
  for (const level of [68, 80]) {
    saveMapChanges([{ target: 'Exalted Orb', kind: 'item', hideFrom: level, gemLevels: [], label: '' }]);
    assert.equal(hidden('Exalted Orb', level - 1), false);
    assert.equal(hidden('Exalted Orb', level), true);
  }
});

await test('changes a group that lists no items', () => {
  const rule = parseFilter(source).rules[2];
  saveMapChanges([{ target: groupTarget(rule), kind: 'group', gemLevels: [], label: '' }]);
  assert.equal(withMapChanges(parseFilter(source)).rules.length, 2);
});

await test('a whole tier or group follows the price tiers, and an item choice wins', () => {
  saveMapChanges([{ target: 'E', kind: 'tier', gemLevels: [], label: '' }]);
  assert.equal(hidden('Exalted Orb', 80), false);
  assert.equal(hidden('Other', 80), false);
  saveMapChanges([
    { target: 'Other', kind: 'item', hideFrom: 70, gemLevels: [], label: '' },
    { target: 'E', kind: 'tier', gemLevels: [], label: '' },
  ]);
  assert.equal(hidden('Exalted Orb', 80), false);
  assert.equal(hidden('Other', 70), true);
  assert.equal(hidden('Other', 69), false);
  saveMapChanges([{ target: 'Currency', kind: 'pool', hideFrom: 68, gemLevels: [], label: '' }]);
  assert.equal(hidden('Other', 68), true);
  assert.equal(validateFilter(writeFilter(withMapChanges(parseFilter(source)))), undefined);
});

await test('an own set hides or shows exactly its items and keeps their group', () => {
  saveMapChanges([{ target: 'set-1', kind: 'set', names: ['Other'], hideFrom: 82, gemLevels: [], label: '' }]);
  assert.equal(hidden('Other', 81), false);
  assert.equal(hidden('Other', 82), true);
  assert.equal(hidden('Exalted Orb', 76), true);
  const changed = withMapChanges(parseFilter(source)).rules.filter((rule) => 'origin' in rule);
  assert.deepEqual(changed.map((rule) => 'origin' in rule && rule.origin), ['Show # Market tier E']);
});

await test('the list order decides between competing changes', () => {
  saveMapChanges([]);
  setMapChange({ target: 'E', kind: 'tier', hideFrom: 70, gemLevels: [], label: '' });
  setMapChange({ target: 'Other', kind: 'item', gemLevels: [], label: '' });
  assert.deepEqual(useMapChangesStore().changes.map(({ kind }) => kind), ['item', 'tier']);
  assert.equal(hidden('Other', 80), false);
  moveMapChange(1, 0);
  assert.equal(hidden('Other', 80), true);
});
