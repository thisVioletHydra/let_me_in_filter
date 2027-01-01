import type { CraftData } from '../sim/data.ts';
import type { Item, Mod } from '../sim/item.ts';

import { craftRulePublication } from '../craft-rule-audit.ts';
import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import fixture from '../data/craft-sim.json' with { type: 'json' };

const data = fixture as unknown as CraftData;
const base = data.bases.find(entry => entry.name === 'Iron Ring')!;
const essence = 'Essence of the Abyss';
const collarbone = 'Preserved Collarbone';
const low = () => 0;

function marked(affix: Mod['affix'], full: boolean): Item {
  const sides = (full ? ['p', 's', 'p', 's', 'p', 's'] : ['p', 's', 'p', 's']) as Mod['affix'][];
  const mods = sides.map((side, index) => ({
    affix: side,
    group: 'base-' + index,
    text: 'original ' + index,
    level: 1,
    rolls: [index + 1],
    tags: [],
    origin: ['fixture'],
  }));
  const seed: Item = { ...newItem(base, 60, low), rarity: 'rare', mods };
  const omen = 'Omen of ' + (affix === 's' ? 'Dextral' : 'Sinistral') + ' Crystallisation';
  const result = apply(data, seed, essence, [omen], low);
  assert.ok(result.ok, result.message);
  assert.equal(result.item.mods.find(mod => mod.text === 'Mark of the Abyssal Lord')?.affix, affix);

  return result.item;
}

for (const side of ['p', 's'] as const) {
  for (const full of [false, true]) {
    test('Bone replaces only ' + side + ' Abyssal Mark on ' + (full ? 'full' : 'open') + ' rare', () => {
      const source = marked(side, full);
      const before = structuredClone(source);
      const mark = before.mods.find(mod => mod.text === 'Mark of the Abyssal Lord')!;
      const keep = before.mods.filter(mod => mod !== mark);
      const result = apply(data, source, collarbone, [], low);
      assert.ok(result.ok, result.message);
      assert.deepEqual(source, before, 'input must stay intact');
      assert.equal(result.item.mods.filter(mod => mod.text === mark.text).length, 0, 'old Mark survived');
      assert.equal(result.item.mods.length, before.mods.length, 'replacement cannot add an extra mod');

      const newMods = result.item.mods.filter(mod => mod.hidden && mod.desecrated);
      assert.equal(newMods.length, 1);
      assert.equal(newMods[0]?.affix, side);

      for (const original of keep)
        assert.deepEqual(result.item.mods.find(mod => mod.group === original.group), original, 'changed another affix');
    });
  }
}

const invalid: [string, string, (item: Item) => Item][] = [
  ['Ancient below ilvl 40', 'Ancient Collarbone', item => ({ ...item, level: 39 })],
  ['Gnawed above ilvl 64', 'Gnawed Collarbone', item => ({ ...item, level: 65 })],
  ['wrong bone class', 'Preserved Rib', item => item],
  ['not rare', collarbone, item => ({ ...item, rarity: 'magic' })],
  ...[false, true].map((hidden): [string, string, (item: Item) => Item] => [
    hidden ? 'already hidden Desecrated' : 'already revealed Desecrated',
    collarbone,
    item => ({ ...item, mods: item.mods.map((mod, index) => index === 0 ? { ...mod, desecrated: true, hidden } : mod) }),
  ]),
];

for (const [label, bone, change] of invalid) {
  test('A Mark cannot bypass a rejected bone: ' + label, () => {
    const item = change(marked('p', false));
    const before = structuredClone(item);
    const result = apply(data, item, bone, ['Omen of Dextral Necromancy'], low);
    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.deepEqual(result.item, before);
    assert.deepEqual(item, before);
  });
}

test('AI ledger does not approve original absolute bone-full text', () => {
  const page = craftRulePublication();
  const full = page.rules.find(rule => rule.id === 'bone-full')!;
  assert.equal(page.scoreAppliesTo, 'originalText');
  assert.equal(full.usableAsFact, false);
  assert.ok(full.confidence < 10);
});

test('AI ledger approves the narrower Mark rule only with current direct evidence', () => {
  const page = craftRulePublication();
  const rule = page.rules.find(entry => entry.id !== 'bone-full' && entry.approved && entry.evidence.some(source =>
    ['game_data', 'official_game_text', 'official_patch'].includes(source.kind)
    && /Mark.of.the.Abyssal.Lord|метк.?.{0,22}повелител|знак.{0,22}повелител/iu.test(source.url + ' ' + source.detail))
    && /Mark of the Abyssal Lord|(?:метк|знак).{1,22}повелител/iu.test(entry.originalText));
  assert.ok(rule, 'No separately approved, directly sourced Mark replacement rule');
  assert.equal(rule.confidence, 10);
  assert.equal(rule.patch, page.currentPatch);
  assert.equal(rule.usableAsFact, true);
});
