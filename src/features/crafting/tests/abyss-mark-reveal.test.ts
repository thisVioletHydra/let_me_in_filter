import type { Item } from '../sim/item.ts';

import { apply, bonePool, choose, craftData, parseItem, reveal } from '../sim/index.ts';
import { possible } from '../sim/reveal.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const text = 'Item Class: Foci\nRarity: Rare\nSpell Focus\nVoodoo Focus\n--------\nItem Level: 82\n--------\n+1 to Level of all Spell Skills\n+90 to maximum Energy Shield\n92% increased Energy Shield\n25% increased Cast Speed\n54% increased Critical Hit Chance for Spells\n32% increased Critical Spell Damage Bonus';

function focus(): Item {
  const parsed = parseItem(craftData, text);

  assert.ok(parsed && typeof parsed !== 'string');
  assert.deepEqual(parsed.unknown, []);
  assert.equal(parsed.item.mods.length, 6);

  return parsed.item;
}

const random = () => 0.99;

// Current glossary promises Mark replacement and an improved tier, but does not
// publish the numerical floor, distribution or an exact guarantee of any tier.
test('Focus with +1 can reveal and select after Essence of the Abyss and Rib without changing other lines', () => {
  const source = focus();
  const marked = apply(craftData, source, 'Essence of the Abyss', ['Omen of Dextral Crystallisation'], random);

  assert.ok(marked.ok, marked.message);
  const mark = marked.item.mods.find(mod => mod.text === 'Mark of the Abyssal Lord');

  assert.ok(mark && mark.affix === 's');
  const keepers = marked.item.mods.filter(mod => mod !== mark);
  const original = structuredClone(marked.item);

  for (const bone of ['Preserved Rib', 'Ancient Rib']) {
    const hidden = apply(craftData, marked.item, bone, [], random);

    assert.ok(hidden.ok, hidden.message);
    assert.equal(hidden.item.mods.length, 6);
    assert.deepEqual(hidden.item.mods.filter(mod => !mod.hidden), keepers);
    assert.equal(hidden.item.mods.find(mod => mod.hidden)?.affix, 's');
    const possibilities = possible(craftData, hidden.item);

    assert.ok(possibilities.length > 0, 'a real mark can be unveiled, not only applied');
    assert.ok(possibilities.every(option => option.share === undefined), 'unknown marked tier odds must not be displayed as measured probabilities');
    const unveiled = reveal(craftData, hidden.item, [], random);

    assert.ok(unveiled.ok, unveiled.message);
    const options = unveiled.item.mods.find(mod => mod.hidden)?.options;

    assert.ok(options?.length);
    assert.ok(options.every(option => option.affix === 's' && option.desecrated && !keepers.some(mod => mod.group === option.group)));
    assert.ok(options.every(option => option.level <= source.level));
    if (bone === 'Ancient Rib') {
      const eligible = bonePool(craftData, { ...hidden.item, mods: keepers }, 's', 40);

      assert.ok(options.every(option => eligible.some(mod => mod.group === option.group && mod.level === option.level)));
    }

    const selected = choose(unveiled.item, 0);

    assert.equal(selected.mods.length, 6);
    assert.equal(selected.mods.some(mod => mod.hidden), false);
    assert.equal(selected.mods.filter(mod => mod.desecrated).length, 1);
    assert.deepEqual(selected.mods.filter(mod => !mod.desecrated), keepers);
    assert.ok(selected.mods.some(mod => mod.text === '+1 to Level of all Spell Skills'));
    assert.equal(apply(craftData, selected, bone, [], random).ok, false, 'cannot desecrate already desecrated item');
    assert.deepEqual(marked.item, original);
  }
});

test('ordinary bone reveal remains available and does not depend on the Mark', () => {
  const source = focus();
  const hidden = apply(craftData, source, 'Ancient Rib', [], random);

  assert.ok(hidden.ok, hidden.message);
  const unveiled = reveal(craftData, hidden.item, [], random);

  assert.ok(unveiled.ok, unveiled.message);
  assert.ok(unveiled.item.mods.find(mod => mod.hidden)?.options?.length);
  assert.equal(choose(unveiled.item, 0).mods.filter(mod => mod.desecrated && !mod.hidden).length, 1);
});


test('Ancient floor preserves a low-only modifier family but does not re-enable low tiers in other families', () => {
  const item = { ...focus(), mods: [], level: 45 };
  const row = { affix: 's' as const, tags: [], text: 'x', spawn: [[item.base.tags[0]!, 100]] as [string, number][] };
  const data = { ...craftData, mods: [['low', 10], ['low', 31], ['high', 20], ['high', 40], ['high', 60]].map(([group, level]) => ({ ...row, group: String(group), level: Number(level) })) };

  data.mods.push({ ...row, abyss: true, group: 'high', level: 12, text: 'alternative' } as typeof data.mods[number]);
  assert.deepEqual(bonePool(data, item, 's', 40).map(mod => [mod.group, mod.level]), [['low', 31], ['high', 40], ['high', 12]]);
  assert.deepEqual(bonePool(data, item, 's', 0).map(mod => mod.level), [10, 31, 20, 40, 12]);
});
