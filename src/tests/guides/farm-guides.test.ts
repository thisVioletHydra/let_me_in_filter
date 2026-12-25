import assert from 'node:assert/strict';
import test from 'node:test';
import strategies from '../../data/farm-strategies.json' with { type: 'json' };

test('every non-temple route covers preparation, rewards and the next run', () => {
  for (const mechanic of strategies) {
    if (mechanic.id === 'vaal') continue;

    for (const guide of mechanic.guides) {
      assert.ok('preparation' in guide && guide.preparation, guide.title);

      const plan = guide.preparation;

      assert.equal(plan.flow.length, 3);
      assert.ok([plan.check, plan.repeat, ...plan.flow].every(text => text.trim()), guide.title);
      assert.ok(guide.steps.length && guide.steps.every(step => step.heading && step.text), guide.title);
      assert.ok(plan.trade.length || plan.modifier, guide.title);

      for (const cost of guide.cost) {
        assert.ok(plan.trade.some(item => item.EN === cost), cost);
      }
    }
  }
});

test('every league says how to sustain it', () => {
  for (const mechanic of strategies) {
    if (mechanic.id !== 'vaal') assert.ok(mechanic.sustain?.text.trim(), mechanic.id);
  }
});

test('copyable terms have both client names and tablet searches use explicit trade stats', () => {
  for (const mechanic of strategies) {
    for (const guide of mechanic.guides) {
      if (!('preparation' in guide) || !guide.preparation) continue;

      const { terms, trade, modifier, passives } = guide.preparation;

      assert.ok(terms.length, guide.title);

      if (modifier) assert.match(modifier.id, /^explicit\.stat_\d+$/u);

      for (const term of [...terms, ...trade, ...passives, ...(modifier ? [modifier] : [])]) {
        assert.match(term.EN, /[a-z]/iu);
        assert.match(term.RU, /[а-яё]/iu);
      }
    }
  }
});
