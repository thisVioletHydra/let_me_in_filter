import assert from 'node:assert/strict';
import test from 'node:test';

import { hourItems, keyOfBaseName, summarize } from '../../market/exchange.ts';

const keys = new Map([['div', 'Divine Orb'], ['ex', 'Exalted Orb'], ['orb', 'Orb of Chance'], ['other', 'Omen']]);
const market = (first: string, second: string, x: number, y: number) =>
  ({ pair: [first, second] as [string, string], volume: { [first]: x, [second]: y } });

test('prices items against Divine and converts Exalted swaps at the hour rate', () => {
  const items = hourItems([
    market('ex', 'div', 300, 1),
    market('orb', 'div', 20, 1),
    market('orb', 'ex', 10, 150),
    market('orb', 'other', 5, 5),
  ], keys);
  const { items: summary } = summarize('League', [{ hour: 0, items }]);

  assert.deepEqual(summary['Orb of Chance'], { divines: 0.05, units: 30 });
  assert.equal(summary['Exalted Orb']?.divines, 0.003333);
  assert.equal(summary['Divine Orb']?.divines, 1);
  assert.equal(summary.Omen, undefined);
});

test('keys uncut gems by level', () => {
  assert.equal(keyOfBaseName('Uncut Skill Gem (Level 14)'), 'Uncut Skill Gem|14');
});
