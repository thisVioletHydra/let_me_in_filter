import type { Drop } from '../../studio/preview/drop-preview.ts';

import { extraSockets } from '../../studio/guides/extra-sockets.ts';
import { previewDrop } from '../../studio/preview/drop-preview.ts';
import { parseFilter, tags } from '../../filter/core/studio.ts';

import prices from '../../data/socket-prices.json' with { type: 'json' };
import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const drop: Drop = {
  base: 'Iron Hat',
  itemClass: 'Helmets',
  rarity: 'Normal',
  itemLevel: 82,
  areaLevel: 80,
  gemLevel: 0,
  stack: 1,
  waystoneTier: 0,
  quality: 0,
  sockets: 2,
  identified: true,
};

for (const path of ['../../filter/data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('sockets above the orb limit are ranked by class, base and count in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const header = (change: Partial<Drop>) => previewDrop(rules, { ...drop, ...change }).rule.header;

    assert.equal(header({ sockets: 3, rarity: 'Rare' }), 'Show # Extra socket | SSS');
    assert.equal(header({ base: 'Ancestral Tiara' }), 'Show # Extra socket | SSS');
    assert.equal(header({ base: 'Sirenscale Gloves', itemClass: 'Gloves' }), 'Show # Extra socket | SS');
    assert.doesNotMatch(header({}), /Extra socket/u);
    assert.doesNotMatch(header({ base: 'Ancestral Tiara', rarity: 'Rare' }), /Extra socket/u);
    assert.equal(header({ base: 'Imperial Greathelm', itemLevel: 80 }), 'Show # Extra socket | S');
    assert.equal(header({ base: 'Imperial Greathelm', rarity: 'Magic', itemLevel: 80 }), 'Show # Extra socket | SS');
    assert.doesNotMatch(header({ base: 'Freebooter Cap' }), /Extra socket/u);
    // Feathered Raiment: the white one is too cheap, the magic one still counts.
    const raiment = { base: 'Feathered Raiment', itemClass: 'Body Armours', sockets: 3 };
    assert.doesNotMatch(header(raiment), /Extra socket(?! \| SSS)/u);
    assert.equal(header({ ...raiment, rarity: 'Magic' }), 'Show # Extra socket');
    // Adherent Cuffs sell only as a magic item.
    assert.doesNotMatch(header({ base: 'Adherent Cuffs', itemClass: 'Gloves' }), /Extra socket/u);
    assert.equal(header({ base: 'Adherent Cuffs', itemClass: 'Gloves', rarity: 'Magic' }), 'Show # Extra socket | S');
    assert.doesNotMatch(header({ base: 'Ancestral Tiara', sockets: 1 }), /Extra socket/u);

    assert.doesNotMatch(header({ base: 'Ancestral Tiara', itemLevel: 79 }), /Extra socket/u);
    assert.equal(header({ sockets: 3, itemLevel: 40 }), 'Show # Extra socket | SSS');

    const body = { base: 'Warlord Cuirass', itemClass: 'Body Armours', rarity: 'Magic' as const };
    assert.doesNotMatch(header(body), /Extra socket/u);
    assert.equal(header({ ...body, sockets: 3 }), 'Show # Extra socket | S');
    assert.equal(header({ ...body, sockets: 4 }), 'Show # Extra socket | SSS');
  });
}

test('every priced variant wears the tier of its price', async () => {
  const { rules } = parseFilter(await fsPromises.readFile(new URL('../../filter/data/originFilter.filter', import.meta.url), 'utf8'));

  for (const [rarity, word] of [['normal', 'Normal'], ['magic', 'Magic']] as const) {
    const listed = rules.filter((rule) => rule.header.startsWith('Show # Extra socket') && rule.lines.some((line) => line.trim() === `Rarity ${word}`))
      .flatMap((rule) => tags(rule, 'BaseType').map((name) => `${name}: ${rule.header.split(' | ')[1] ?? 'green'}`));
    const expected = Object.entries(prices.bases).flatMap(([name, price]) => {
      const divines = price[rarity].chaos / prices.chaosPerDivine + 0.002;
      const tier = divines >= 11 ? 'SSS' : divines >= 2.2 ? 'SS' : divines >= 1 ? 'S' : 'green';

      return price[rarity].chaos >= 10 ? [`${name}: ${tier}`] : [];
    });
    assert.deepEqual(listed.sort(), expected.sort());
  }

  assert.deepEqual(extraSockets(rules).limits.map(({ orb, drop, vaal }) => [orb, drop, vaal]), [[1, 2, 3], [2, 3, 4]]);
});
