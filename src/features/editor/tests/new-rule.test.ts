import { duplicateCustomRule, exactRuleBase, makeCustomRule, removeConfirmedRule, rulesForBase, suggestRuleBases } from '../new-rule.ts';
import { parseFilter, writeFilter } from '#filter/core/studio.ts';
import { checkFilter } from '#filter/validation/validate.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('new rule creation requires a canonical exact item base, never free-form or unique names', () => {
  assert.equal(exactRuleBase(' utility belt '), 'Utility Belt');
  assert.equal(exactRuleBase('DIVINE ORB'), 'Divine Orb');
  assert.equal(exactRuleBase('Mageblood'), undefined);
  assert.equal(exactRuleBase('Mageblood Utility Belt'), undefined);
  assert.equal(exactRuleBase(''), undefined);
  assert.equal(exactRuleBase('Utility Belt"\nHide'), undefined);
  assert.equal(makeCustomRule(1, { base: '', name: '', visibility: 'Hide' }), undefined);
  assert.equal(makeCustomRule(1, { base: 'Utility Belt', name: 'name\nHide', visibility: 'Show' }), undefined);
  assert.deepEqual(suggestRuleBases(''), []);
  assert.ok(suggestRuleBases('utility').includes('Utility Belt'));
  assert.ok(!suggestRuleBases('mageblood').length);
});

test('create distinct valid Show/Hide rules; duplicate detection and counts are exact', () => {
  const rule = makeCustomRule(2, { base: 'utility belt', name: 'my belt', visibility: 'Show' })!;
  const hide = makeCustomRule(3, { base: 'utility belt', name: '', visibility: 'Hide' })!;

  assert.equal(rule.header, 'Show # Пользовательское правило: my belt');
  assert.equal(hide.header, 'Hide # Пользовательское правило: Utility Belt');
  assert.deepEqual(hide.lines, ['BaseType == "Utility Belt"']);
  assert.equal(rulesForBase([rule, hide], 'Utility Belt'), 2);
  assert.equal(duplicateCustomRule([rule], rule), true);
  assert.equal(duplicateCustomRule([rule], hide), false);
  const serialized = writeFilter({ preamble: [], rules: [rule, hide] });

  assert.deepEqual(checkFilter(serialized).filter(issue => issue.severity === 'error'), []);
  assert.equal(parseFilter(serialized).rules.length, 2);
});

test('cancelled deletion never changes draft; one confirmation removes captured id after reordering', async () => {
  const draft = parseFilter('Show\nBaseType == "Divine Orb"\n\nShow\nBaseType == "Utility Belt"\n');
  const rule = draft.rules[0]!;
  let confirmations = 0;
  const before = writeFilter(draft);

  const cancelled = await removeConfirmedRule(() => draft.rules, rule, async () => {
    confirmations += 1;

    return false;
  });

  assert.equal(cancelled, undefined);
  assert.equal(confirmations, 1);
  assert.equal(writeFilter(draft), before);
  const removed = await removeConfirmedRule(() => draft.rules, rule, async () => {
    confirmations += 1;
    draft.rules.reverse();

    return true;
  });

  assert.equal(removed, 1);
  assert.equal(confirmations, 2);
  assert.equal(draft.rules.length, 1);
  assert.ok(draft.rules[0]?.lines.includes('BaseType == "Utility Belt"'));
});
