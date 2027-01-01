import { jewelRegex } from '../jewel-regex.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

function found(query: string, lines: string[]): boolean {
  return [...query.matchAll(/"([^"]+)"/gu)].every(([, group]) => lines.some(line => new RegExp(group!, 'iu').test(line)));
}

test('broad scan catches high rolls without requiring speed, shield, or mana', () => {
  const english = jewelRegex('EN', 'price-check');
  const russian = jewelRegex('RU', 'price-check');

  for (const mod of ['14% increased Critical Damage Bonus', '10% increased Damage with Swords', '12% increased Projectile Damage', '10% increased Elemental Damage', '15% faster start of Energy Shield Recharge', '5% increased Cooldown Recovery Rate', '6% increased bonuses gained from Equipped Quiver'])
    assert.ok(found(english, ['Item Class: Jewels', mod]), mod);

  for (const mod of ['14% увеличение бонуса к критическому урону', '10% увеличение урона от стихий', '12% увеличение урона снарядов', '15% ускорение начала перезарядки энергетического щита', '5% повышение скорости перезарядки умений'])
    assert.ok(found(russian, ['Класс предмета: Самоцветы', mod]), mod);

  assert.ok(!found(english, ['Jewel', '3% increased Cast Speed', 'Minions have 19% increased Critical Damage Bonus']));
  assert.ok(!found(russian, ['Самоцвет', '3% повышение скорости сотворения чар', '18% увеличение бонуса к критическому урону приспешников']));
  assert.ok(!found(english, ['Ring', '18% increased Critical Damage Bonus']));
  assert.ok(!found(russian, ['Кольцо', '18% увеличение бонуса к критическому урону']));
});

test('minion preset accepts coherent minion pairs without borrowing a player stat', () => {
  const english = jewelRegex('EN', 'minion');
  const russian = jewelRegex('RU', 'minion');
  assert.ok(found(english, ['Item Class: Jewels', 'Minions deal 12% increased Damage', 'Minions have 19% increased Critical Damage Bonus']));
  assert.ok(found(english, ['Item Class: Jewels', 'Minions deal 12% increased Damage', 'Minions have 4% increased Attack and Cast Speed']));
  assert.ok(!found(english, ['Item Class: Jewels', 'Minions deal 12% increased Damage', '18% increased Critical Damage Bonus']));
  assert.ok(!found(english, ['Item Class: Jewels', '12% increased Spell Damage', 'Minions have 19% increased Critical Damage Bonus']));
  assert.ok(found(russian, ['Самоцвет', 'Приспешники имеют 12% увеличение урона', '19% увеличение бонуса к критическому урону приспешников']));
  assert.ok(!found(russian, ['Самоцвет', 'Приспешники имеют 12% увеличение урона', '18% увеличение бонуса к критическому урону']));
});

test('each of six copied queries fits the game limit', () => {
  for (const language of ['EN', 'RU'] as const)
    for (const preset of ['price-check', 'pair', 'minion'] as const)
      assert.ok(jewelRegex(language, preset).length <= 250);
});
