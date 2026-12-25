import { checkFilter } from '../../filter/validation/validate.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

await test('reports physical lines, including disabled rules, and explains PoE 2 changes', () => {
  const issues = checkFilter([
    '# Header',
    '# studio-disabled Show',
    '# studio-disabled BadCommand',
    'Show',
    'Class == "Body Armour"',
    'MapTier >= 15',
    'WaystoneTier >= "16"',
    'SetBackgroundColor 255 0 2 256',
    'PlayAlertSound 17 100',
    'MinimapIcon 2 Pink Unknown',
    'BaseType == "Waystone (Tier 15)',
    'SetFontSize >= 45',
    'WaystoneTire 15',
  ].join('\n'));
  assert.deepEqual(issues.map(({ line, rule, severity }) => [line, rule, severity]), [
    [5, 2, 'error'],
    [6, 2, 'error'],
    [7, 2, 'error'],
    [8, 2, 'error'],
    [9, 2, 'error'],
    [10, 2, 'error'],
    [11, 2, 'error'],
    [12, 2, 'error'],
    [13, 2, 'error'],
  ]);
  assert.match(issues[0].message, /Body Armours/u);
  assert.match(issues[1].message, /WaystoneTier/u);
});

await test('accepts valid map syntax and warns when no waystone can match', () => {
  const good = '  Show # Comment\nClass == "Waystones"\nWaystoneTier >=15\nWaystoneTier <= 16\nSetFontSize 45\nCustomAlertSound "map #15.mp3"\n';
  assert.deepEqual(checkFilter(good), []);

  for (const source of [
    good.replace('<= 16', '< 14'),
    good.replace('"Waystones"', '"Tablet"'),
    good.replace('>=15', '== 17'),
  ]) {
    const issues = checkFilter(source);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].severity, 'warning');
  }
});

await test('the bundled PoE 2 1.0 default filter passes the check', async () => {
  const source = await fsPromises.readFile(new URL('../../filter/data/originFilter.filter', import.meta.url), 'utf8');
  assert.deepEqual(checkFilter(source), []);
});
