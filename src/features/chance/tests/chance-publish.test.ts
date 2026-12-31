import { readMarket } from '#market/snapshot.ts';
import { recipes, selectedBases, topPrice } from '../chance-preset.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';
import { publishFilter } from '#filter/render/publish.ts';
import { parseFilter } from '#filter/core/studio.ts';
import { applySettings, diffSettings } from '#shared/studio/user-settings.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('the published filter hides exactly the chance bases the site leaves unchecked', async () => {
  const read = (path: string): Promise<string> => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
  const [market, fallback] = await Promise.all([read('../../../../pages-data/market.json'), read('../../../filter/data/originFilter.filter')]);
  const { filter: published } = publishFilter(readMarket(JSON.parse(market)), fallback);
  const { rules } = parseFilter(published);
  const presets = rules.filter(({ header }) => header === 'Hide # Loot Studio chance preset');
  const hidden = presets.flatMap(({ lines }) => lines.filter((line) => line.startsWith('BaseType')))
    .flatMap((line) => [...line.matchAll(/"([^"]+)"/gu)].map(([, base]) => base));
  const unchecked = recipes.map(({ base }) => base).filter((base) => !selectedBases().includes(base));

  assert.equal(presets.length, unchecked.length ? 1 : 0);
  assert.deepEqual(hidden, unchecked);
  assert.deepEqual(unchecked, recipes.map(({ base }) => base).filter((base) => topPrice(base) < 1));

  const utility = previewDrop(rules, {
    base: 'Utility Belt',
    areaLevel: 81,
    itemClass: 'Belts',
    rarity: 'Normal',
    itemLevel: 81,
    stack: 1,
    gemLevel: 0,
    waystoneTier: 0,
    quality: 0,
    sockets: 0,
    identified: true,
  }).rule;

  if (selectedBases().includes('Utility Belt')) {
    assert.equal(utility.header, 'Show # White Utility Belt for Orb of Chance');
    assert.ok(utility.lines.includes('SetBorderColor 249 53 97 255'));
  } else {
    assert.equal(utility.header, 'Hide # Loot Studio chance preset');
  }

  // A cheap base must not get the chance highlight from any earlier rule either.
  const { rule } = previewDrop(rules, {
    base: 'Intricate Crest Shield',
    areaLevel: 81,
    itemClass: 'Shields',
    rarity: 'Normal',
    itemLevel: 81,
    stack: 1,
    gemLevel: 0,
    waystoneTier: 0,
    quality: 0,
    sockets: 0,
    identified: true,
  });
  assert.equal(rule.header === 'Show # Orb of Chance base', topPrice('Intricate Crest Shield') >= 1);
});

test('legacy saved Utility Belt edits survive the palette update', async () => {
  const published = await fsPromises.readFile(new URL('../../../filter/data/originFilter.filter', import.meta.url), 'utf8');
  const header = 'Show # White Utility Belt for Orb of Chance';
  const updated = parseFilter(published).rules.find(rule => rule.header === header)!;
  const previous = published.replace(
    updated.lines.join('\n'),
    updated.lines.filter(line => !line.startsWith('SetBackgroundColor')).map(line => line.startsWith('SetBorderColor') ? 'SetBorderColor 49 153 97 244' : line).join('\n'),
  );
  const draft = parseFilter(previous);
  const edited = draft.rules.find(rule => rule.header === header)!;

  assert.ok(edited.lines.includes('SetBorderColor 49 153 97 244'));
  edited.lines = edited.lines.map(line => line === 'SetFontSize 36' ? 'SetFontSize 40' : line);

  const { draft: restored, missing } = applySettings(published, diffSettings(previous, draft));
  const restoredRule = restored.rules.find(rule => rule.header === header)!;

  assert.equal(missing, 0);
  assert.ok(restoredRule.lines.includes('SetFontSize 40'));
  assert.ok(restoredRule.lines.includes('SetBorderColor 249 53 97 255'));
});
