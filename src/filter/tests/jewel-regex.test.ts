import assert from 'node:assert/strict';
import test from 'node:test';

import { jewelRegex } from '#studio/jewel-regex';
import { jewels } from '../../data/jewel-guide.ts';

// Поиск в игре: группы в кавычках должны совпасть все, каждая по любой строке предмета.
function found(query: string, lines: string[]): boolean {
  return [...query.matchAll(/"([^"]+)"/gu)].every(([, group]) => lines.some(line => new RegExp(group, 'iu').test(line)));
}

for (const language of ['EN', 'RU'] as const) {
  const column = language === 'EN' ? 0 : 1;
  const cards = jewels.flatMap(jewel => [...jewel.magic.cards, ...jewel.rare.cards]);
  const rolled = (mods: string[][]) => mods.map(mod => mod[column].replace(/\((\d+)–\d+\)/u, '$1'));
  const { pair } = jewelRegex(language);

  test('jewel regex ' + language + ' fits the game search box', () => {
    assert.ok(pair.length <= 250, String(pair.length));
  });

  test('jewel regex ' + language + ' keeps good jewels and skips trash', () => {
    for (const card of cards.filter(entry => entry.kind !== 'sell')) {
      const lines = rolled(card.mods);
      if (card.kind === 'keep')
        assert.ok(found(pair, lines), lines.join(' / '));
      else
        assert.ok(!found(pair, lines), lines.join(' / '));
    }
  });
}
