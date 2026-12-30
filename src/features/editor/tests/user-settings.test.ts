import { applySettings, diffSettings } from '../../../shared/studio/user-settings.ts';
import { command, parseFilter, setCommand, tags, writeFilter } from '../../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const rule = (tier: string, names: string, size = 36): string => `Show # Market tier ${tier}\nBaseType == ${names}\nSetFontSize ${size}`;
const old = [rule('A', '"Divine Orb" "Chaos Orb"'), rule('B', '"Exalted Orb"'), 'Hide # Rest\nClass "Gems"'].join('\n\n');

await test('untouched filter produces empty settings', async () => {
  const published = await fsPromises.readFile('pages-data/let_me_in.filter', 'utf8');
  const settings = diffSettings(published, parseFilter(published));
  assert.deepEqual([settings.changes, settings.removed, settings.moved, settings.added], [[], [], [], []]);
  assert.equal(writeFilter(applySettings(published, settings).draft), writeFilter(parseFilter(published)));
});

await test('edits follow their rules into a newer publication', () => {
  const draft = parseFilter(old);
  setCommand(draft.rules[0], 'SetFontSize', '45');
  draft.rules[2].header = 'Show # Rest';
  draft.rules.unshift({ id: 4, header: 'Show # Mine', lines: ['BaseType == "Gold"'], enabled: true });
  draft.rules.splice(2, 1);
  const settings = diffSettings(old, draft);

  const next = [rule('S', '"Mirror of Kalandra"'), rule('A', '"Divine Orb" "Vaal Orb"', 38), rule('B', '"Exalted Orb"'), 'Hide # Rest\nClass "Gems"'].join('\n\n');
  const { draft: result, missing } = applySettings(next, settings);
  assert.equal(missing, 0);
  assert.deepEqual(result.rules.map(({ header }) => header), ['Show # Mine', 'Show # Market tier S', 'Show # Market tier A', 'Show # Rest']);
  assert.equal(command(result.rules[2], 'SetFontSize'), '45');
  assert.deepEqual(tags(result.rules[2], 'BaseType'), ['Divine Orb', 'Vaal Orb']);
});

await test('keeps an edit whose rule is temporarily gone', () => {
  const draft = parseFilter(old);
  setCommand(draft.rules[1], 'SetFontSize', '45');
  const settings = diffSettings(old, draft);
  const without = rule('A', '"Divine Orb"');
  const applied = applySettings(without, settings);
  assert.equal(applied.missing, 1);
  const saved = diffSettings(without, applied.draft, settings);
  assert.equal(command(applySettings(old, saved).draft.rules[1], 'SetFontSize'), '45');
});

await test('moved and split rules are restored', () => {
  const draft = parseFilter(old);
  const [first, second, third] = draft.rules;
  setCommand(first, 'BaseType', '== "Divine Orb"');
  draft.rules = [second, { ...first, id: 4, lines: ['BaseType == "Chaos Orb"'] }, first, third];
  assert.equal(writeFilter(applySettings(old, diffSettings(old, draft)).draft), writeFilter(draft));
});
