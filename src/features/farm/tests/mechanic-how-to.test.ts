import assert from 'node:assert/strict';
import test from 'node:test';
import mechanics from '../data/farm-strategies.json' with { type: 'json' };
import notes from '../data/farm-notes.json' with { type: 'json' };
import rules from '../data/mechanic-how-to.json' with { type: 'json' };

test('all farming and incidental mechanics explain the game loop in both languages', () => {
  assert.deepEqual(Object.keys(rules).sort(), [...mechanics, ...notes].map(item => item.id).sort());

  for (const [id, rule] of Object.entries(rules)) {
    assert.ok(rule.steps.length >= 3 && rule.steps.length <= 5, id);
    assert.ok(rule.tips.length >= 2, id);
    assert.ok(rule.sources.length > 0, id);

    for (const phrase of [...rule.steps, ...rule.tips, ...('colors' in rule ? rule.colors : [])]) {
      assert.match(phrase.ru, /[а-яё]/iu, id);
      assert.match(phrase.en, /[a-z]/iu, id);
      assert.doesNotMatch(phrase.en, /[а-яё]/iu, id);
    }

    for (const source of rule.sources) {
      assert.equal(new URL(source.url).protocol, 'https:', id);
      assert.ok(source.title.trim(), id);
    }
  }
});

test('Delirium colour legend describes events without promising specific rewards', () => {
  assert.deepEqual(rules.delirium.colors.map(item => item.color).sort(), ['gold', 'neutral', 'purple', 'red', 'teal']);
  assert.match(rules.delirium.colors.find(item => item.color === 'teal')!.ru, /не гарантирует/u);
  assert.match(rules.delirium.tips[0]!.ru, /полосы/u);
  assert.match(rules.delirium.steps[1]!.ru, /туман/u);
});
