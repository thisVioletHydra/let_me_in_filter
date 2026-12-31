import { gameLanguage } from '#shared/studio/game-language.ts';
import { jewelColor } from '../jewel-preferences.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('validate stored selections before rendering tools', () => {
  assert.equal(gameLanguage('RU'), 'RU');
  assert.equal(gameLanguage('EN'), 'EN');
  assert.equal(gameLanguage('en'), undefined);
  assert.equal(gameLanguage('broken'), undefined);
  assert.equal(gameLanguage(null), undefined);
  assert.equal(jewelColor('diamond'), 'diamond');
  assert.equal(jewelColor('ruby'), 'ruby');
  assert.equal(jewelColor('not-present'), undefined);
  assert.equal(jewelColor({ color: 'diamond' }), undefined);
});
