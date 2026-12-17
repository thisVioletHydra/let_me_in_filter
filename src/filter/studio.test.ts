import assert from 'node:assert/strict';
import test from 'node:test';

import { command, conditions, parseFilter, setCommand, setConditions, writeFilter } from './studio.ts';
import { validateFilter } from './validate.ts';

const fixture = '# Filter\n\nShow # Market tier SS\nBaseType == "Divine Orb"\n\tCustomAlertSound "drop.mp3"\n\tContinue\n\nHide\nBaseType == "Scroll of Wisdom"\nAreaLevel >= 65\n';

await test('keeps the original order, comments and unedited actions after saving', () => {
  const document = parseFilter(fixture);
  const [rule] = document.rules;
  setCommand(rule, 'SetFontSize', '35');
  setConditions(rule, 'BaseType == "Divine Orb"\nStackSize >= 2');
  const output = writeFilter(document);
  const parsed = parseFilter(output);
  assert.equal(parsed.rules.length, 2);
  assert.equal(command(parsed.rules[0], 'SetFontSize'), '35');
  assert.equal(command(parsed.rules[0], 'CustomAlertSound'), '"drop.mp3"');
  assert.deepEqual(conditions(parsed.rules[0]), ['BaseType == "Divine Orb"', 'StackSize >= 2']);
  assert.match(output, /Continue\n\nHide/u);
  assert.equal(validateFilter(output), undefined);
});

await test('persists disabled rules as comments and restores them when reopened', () => {
  const document = parseFilter(fixture);
  document.rules[0].enabled = false;
  const output = writeFilter(document);
  assert.doesNotMatch(output, /^Show/mu);
  assert.equal(parseFilter(output).rules[0].enabled, false);
  assert.equal(parseFilter(output).rules[1].enabled, true);
  assert.equal(writeFilter(parseFilter(output)), output);
});
