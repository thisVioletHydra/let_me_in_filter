import { jewelRegex } from '../jewel-regex.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const examples = [
  {
    name: 'Gale Vessel',
    EN: ['Item Class: Jewels', 'Sapphire', 'Item Level: 57', '9% increased Spell Damage', '12% increased Critical Damage Bonus', '2% increased Cast Speed', '12% increased maximum Energy Shield'],
    RU: ['Класс предмета: Самоцветы', 'Сапфир', 'Уровень предмета: 57', '9% увеличение урона от чар', '12% увеличение бонуса к критическому урону', '2% повышение скорости сотворения чар', '12% увеличение максимума энергетического щита'],
  },
  {
    name: 'Loath Drop',
    EN: ['Item Class: Jewels', 'Sapphire', '13% increased Critical Damage Bonus', '8% increased Elemental Damage', '18% increased maximum Energy Shield', '10% increased Mana Regeneration Rate'],
    RU: ['Класс предмета: Самоцветы', 'Сапфир', '13% увеличение бонуса к критическому урону', '8% увеличение урона от стихий', '18% увеличение максимума энергетического щита', '10% повышение скорости регенерации маны'],
  },
  {
    name: 'Spirit Wound',
    EN: ['Item Class: Jewels', 'Ruby', '14% increased Critical Damage Bonus', '12% increased Attack Damage', '11% increased Melee Damage', '7% increased Life Regeneration Rate'],
    RU: ['Класс предмета: Самоцветы', 'Рубин', '14% увеличение бонуса к критическому урону', '12% увеличение урона от атак', '11% увеличение урона в ближнем бою', '7% повышение скорости регенерации здоровья'],
  },
  {
    name: 'Spirit Pause',
    EN: ['Item Class: Jewels', 'Emerald', '10% increased Lightning Damage', '16% increased Critical Damage Bonus', '12% increased Attack Damage', '2% increased Attack Speed'],
    RU: ['Класс предмета: Самоцветы', 'Изумруд', '10% увеличение урона от молнии', '16% увеличение бонуса к критическому урону', '12% увеличение урона от атак', '2% повышение скорости атаки'],
  },
] as const;

function matches(query: string, lines: readonly string[]): boolean {
  const groups = [...query.matchAll(/"([^"]+)"/gu)].map(([, group]) => new RegExp(group!, 'iu'));

  return groups.length > 0 && groups.every(group => lines.some(line => group.test(line)));
}

for (const lang of ['EN', 'RU'] as const) {
  for (const sample of examples)
    test(lang + ': combinations keeps ' + sample.name, () => assert.ok(matches(jewelRegex(lang, 'combinations'), sample[lang])));

  const jewel = lang === 'EN' ? 'Item Class: Jewels' : 'Класс предмета: Самоцветы';
  const minion = lang === 'EN'
    ? ['Minions deal 12% increased Damage', 'Minions have 4% increased Attack and Cast Speed', 'Minions have 19% increased Critical Damage Bonus']
    : ['Приспешники имеют 12% увеличение урона', 'Приспешники имеют 4% повышение скорости атаки и сотворения чар', '19% увеличение бонуса к критическому урону приспешников'];
  const player = lang === 'EN'
    ? ['2% increased Cast Speed', '9% increased Spell Damage']
    : ['2% повышение скорости сотворения чар', '9% увеличение урона от чар'];

  test(lang + ': player scans reject minion-only affixes', () => {
    for (const preset of ['price-check', 'pair', 'combinations'] as const)
      assert.ok(!matches(jewelRegex(lang, preset), [jewel, ...minion]));
  });

  test(lang + ': low-roll personal pair remains valid despite a minion affix', () => {
    assert.ok(matches(jewelRegex(lang, 'combinations'), [jewel, ...player, minion[2]!]));
    assert.ok(matches(jewelRegex(lang, 'pair'), [jewel, ...player, minion[2]!]));
  });

  test(lang + ': a single personal mod cannot satisfy both groups', () => {
    for (const line of [...player, minion[2]!])
      assert.ok(!matches(jewelRegex(lang, 'combinations'), [jewel, line]));
  });

  test(lang + ': pure minion pair still matches dedicated scan', () => assert.ok(matches(jewelRegex(lang, 'minion'), [jewel, ...minion])));

  test(lang + ': every query fits the game input', () => {
    for (const preset of ['price-check', 'pair', 'combinations', 'minion'] as const)
      assert.ok(jewelRegex(lang, preset).length <= 250);
  });
}
