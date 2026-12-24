import type { Drop } from '../../studio/drop-preview.ts';

import prices from '../../data/socket-prices.json' with { type: 'json' };
import { extraSockets } from '../../studio/extra-sockets.ts';
import { previewDrop } from '../../studio/drop-preview.ts';
import { parseFilter, tags } from '../core/studio.ts';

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

for (const path of ['../data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('sockets above the orb limit are ranked by class, base and count in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const header = (change: Partial<Drop>) => previewDrop(rules, { ...drop, ...change }).rule.header;

    assert.equal(header({ sockets: 3, rarity: 'Rare' }), 'Show # Extra socket | SSS');
    assert.equal(header({ base: 'Ancestral Tiara' }), 'Show # Extra socket | S');
    assert.equal(header({}), 'Show # Extra socket');
    assert.doesNotMatch(header({ base: 'Ancestral Tiara', rarity: 'Rare' }), /Extra socket/u);
    assert.equal(header({ base: 'Imperial Greathelm', rarity: 'Magic', itemLevel: 80 }), 'Show # Extra socket | S');
    assert.equal(header({ base: 'Iron Hat', rarity: 'Magic' }), 'Show # Extra socket');
    assert.equal(header({ base: 'Freebooter Cap' }), 'Show # Extra socket');
    assert.doesNotMatch(header({ base: 'Ancestral Tiara', sockets: 1 }), /Extra socket/u);

    assert.doesNotMatch(header({ base: 'Ancestral Tiara', itemLevel: 79 }), /Extra socket/u);
    assert.equal(header({ sockets: 3, itemLevel: 40 }), 'Show # Extra socket | SSS');

    const body = { base: 'Warlord Cuirass', itemClass: 'Body Armours', rarity: 'Magic' as const };
    assert.doesNotMatch(header(body), /Extra socket/u);
    assert.equal(header({ ...body, sockets: 3 }), 'Show # Extra socket | S');
    assert.equal(header({ ...body, sockets: 4 }), 'Show # Extra socket | SSS');
  });
}

test('the S rules hold exactly the bases that sell for a divine', async () => {
  const { rules } = parseFilter(await fsPromises.readFile(new URL('../data/originFilter.filter', import.meta.url), 'utf8'));
  for (const [rarity, word] of [['normal', 'Normal'], ['magic', 'Magic']] as const) {
    const listed = rules.filter((rule) => rule.header === 'Show # Extra socket | S' && rule.lines.some((line) => line.trim() === `Rarity ${word}`))
      .flatMap((rule) => tags(rule, 'BaseType'));
    const valuable = Object.entries(prices.bases).filter(([, price]) => price[rarity].chaos >= prices.chaosPerDivine - 0.05).map(([name]) => name);
    assert.deepEqual(listed.sort(), valuable.sort());
  }

  assert.deepEqual(extraSockets(rules).limits.map(({ orb, drop, vaal }) => [orb, drop, vaal]), [[1, 2, 3], [2, 3, 4]]);
});
