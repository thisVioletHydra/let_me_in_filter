import { previewDrop, previewSound } from '../../../shared/studio/drop-preview.ts';
import { command, parseFilter } from '../../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const map = {
  base: 'Waystone (Tier 15)',
  itemClass: 'Waystones',
  rarity: 'Rare',
  itemLevel: 80,
  areaLevel: 80,
  gemLevel: 0,
  stack: 1,
  waystoneTier: 15,
  quality: 0,
  sockets: 0,
  identified: false,
};

await test('resolves the final appearance through Continue and honors explicit effect removal', () => {
  const { rules } = parseFilter([
    'Show\nClass == "Waystones"\nWaystoneTier >=15\nPlayEffect Pink Temp\nMinimapIcon 0 Pink Star\nPlayAlertSound 2 100\nContinue',
    'Show\nBaseType == "Waystone (Tier 15)"\nPlayEffect None\nPlayAlertSoundPositional 3 200',
    'Hide\nClass == "Waystones"',
  ].join('\n\n'));
  const result = previewDrop(rules, map);
  assert.deepEqual(result.overrides, [1, 2]);
  assert.equal(result.rule.header, 'Show');
  assert.equal(command(result.rule, 'PlayEffect'), 'None');
  assert.equal(command(result.rule, 'MinimapIcon'), '0 Pink Star');
  assert.deepEqual(previewSound(result.rule), { label: '№3 · 3D · 200 / 300', id: 3, volume: 200 });
});

await test('reports unsupported conditions only for potentially matching rules', () => {
  const { rules } = parseFilter([
    'Show\nHasExplicitMod "Unspecified"\nClass == "Amulets"',
    'Show\nHasExplicitMod "Unspecified"\nClass == "Waystones"',
    'Hide\nWaystoneTier >= 14',
  ].join('\n\n'));
  const result = previewDrop(rules, map);
  assert.deepEqual(result.unresolved, [2]);
  assert.equal(result.rule.header, 'Hide');
});

await test('reports custom sounds and honors the disabled built-in sound', () => {
  const { rules } = parseFilter('Show\nCustomAlertSoundOptional "example.ogg" 110\nPlayAlertSound None');
  assert.deepEqual(previewSound(rules[0]), { label: 'example.ogg · 110 / 300', volume: 110 });
});
