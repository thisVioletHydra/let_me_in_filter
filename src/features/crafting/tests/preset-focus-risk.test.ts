import { apply, craftData, craftPresets, pool, presetItem, weightOf } from '../sim/index.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';

void nodeTest('the focus preset no longer requires two rare critical suffixes', () => {
  const preset = craftPresets.find(entry => entry.id === 'voodoo-focus')!;
  const base = craftData.bases.find(entry => entry.name === preset.base)!;
  const item = presetItem(craftData, base, preset);
  const critical = /increased Critical (Hit Chance for Spells|Spell Damage Bonus)/u;
  const first = pool(craftData, item, 's', 44);
  const second = pool(craftData, item, 's', 50);
  const weight = (mods: typeof first) => mods.reduce((sum, mod) => sum + weightOf(craftData, base, mod)!, 0);

  assert.ok(first.every(mod => weightOf(craftData, base, mod) !== undefined));
  assert.ok(second.every(mod => weightOf(craftData, base, mod) !== undefined));
  assert.equal(weight(first.filter(mod => critical.test(mod.text))) / weight(first), 1000 / 15100);

  const criticalMods = second.filter(mod => critical.test(mod.text));
  assert.equal(criticalMods.length, 2);

  for (const firstCrit of criticalMods) {
    const remaining = second.filter(mod => mod.group !== firstCrit.group);
    assert.equal(weight(remaining.filter(mod => critical.test(mod.text))) / weight(remaining), 250 / 9100);
  }

  const probability = (1000 / 15100) * (250 / 9100);

  assert.ok(probability > 0.0018 && probability < 0.0019);
  assert.equal(preset.steps.some(step => 'need' in step), false);
  assert.equal(preset.goal?.some(need => need.mod.includes('Critical')), false);
  assert.ok(preset.goal?.some(need => need.mod.includes('more Spell Damage')));
});


void nodeTest('a magic +1 focus can guarantee spell crit without rolling another suffix', () => {
  const preset = craftPresets.find(entry => entry.id === 'voodoo-focus-crit')!;
  const base = craftData.bases.find(entry => entry.name === preset.base)!;
  const item = presetItem(craftData, base, preset);
  const action = apply(craftData, item, 'Greater Essence of Seeking', [], () => 0);

  assert.ok(action.ok);
  assert.equal(action.item.rarity, 'rare');
  assert.ok(action.item.mods.some(mod => mod.text === '+1 to Level of all Spell Skills'));
  assert.ok(action.item.mods.some(mod => mod.text.includes('increased Critical Hit Chance for Spells') && mod.rolls[0] === 47 && mod.crafted));
  assert.equal(apply(craftData, action.item, 'Greater Essence of Sorcery').ok, false);
});
