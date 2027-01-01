import { jewelRegex } from '../jewel-regex.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const cases = {
  EN: {
    jewel: 'Item Class: Jewels',
    speed: '3% increased Cast Speed',
    crit: '17% increased Critical Damage Bonus',
    minionCrit: 'Minions have 19% increased Critical Damage Bonus',
    minionChance: 'Minions have 12% increased Critical Hit Chance',
    minionSpeed: 'Minions have 3% increased Attack and Cast Speed',
    chaos: '12% increased Chaos Damage',
  },
  RU: {
    jewel: 'Класс предмета: Самоцветы',
    speed: '3% повышение скорости сотворения чар',
    crit: '17% увеличение бонуса к критическому урону',
    minionCrit: 'Приспешники имеют 19% увеличение бонуса к критическому урону',
    minionChance: 'Приспешники имеют 12% повышение шанса критического удара',
    minionSpeed: 'Приспешники имеют 3% повышение скорости атаки и сотворения чар',
    chaos: '12% увеличение урона хаосом',
  },
} as const;

for (const language of ['EN', 'RU'] as const) {
  const query = jewelRegex(language);
  const fields = [...query.matchAll(/"([^"]+)"/gu)].map(m => new RegExp(m[1]!, 'iu'));
  const v = cases[language];
  const hit = (...lines: string[]) => fields.every(re => [v.jewel, ...lines].some(line => re.test(line)));

  test(language + ': player cast speed and minion critical damage are not a player pair', () => assert.equal(hit(v.speed, v.minionCrit), false));
  test(language + ': minion speed cannot fill the player speed slot', () => assert.equal(hit(v.minionSpeed, v.crit), false));
  test(language + ': minion critical chance is not a substitute for player damage', () => assert.equal(hit(v.speed, v.minionChance), false));
  test(language + ': a minion line does not veto a genuine player pair', () => assert.equal(hit(v.speed, v.crit, v.minionChance), true));
  test(language + ': cast speed and chaos remain a valid player pair on a mixed Sapphire', () => assert.equal(hit(v.speed, v.chaos, v.minionCrit), true));
  test(language + ': query stays within the 250-character game limit', () => assert.ok(query.length > 0 && query.length <= 250));
}
test('RU: actual localized suffix приспешников cannot fill player crit slot', () => {
  const fields = [...jewelRegex('RU').matchAll(/"([^"]+)"/gu)].map(m => new RegExp(m[1]!, 'iu'));
  const lines = ['Класс предмета: Самоцветы', '3% повышение скорости сотворения чар', '19% увеличение бонуса к критическому урону приспешников'];
  assert.equal(fields.every(re => lines.some(line => re.test(line))), false);
});
