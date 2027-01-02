import type { Rule } from '../core/studio.ts';

import { command, parseFilter, tags } from '../core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const read = (path: string) => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
const exported = await read('../../../pages-data/let_me_in.filter');

function silver(rule: Rule) {
  const light = (key: string) => {
    const [r, g, b, alpha] = command(rule, key).split(' ').map(Number);
    assert.ok(alpha >= 230 && Math.max(r, g, b) - Math.min(r, g, b) <= 22 && r <= b + 4, rule.header + ': smoky silver ' + key);
    const linear = (v: number) => v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4;

    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  };
  const ink = light('SetTextColor');
  const paper = light('SetBackgroundColor');

  assert.ok((ink + 0.05) / (paper + 0.05) >= 4.5, rule.header + ': legible silver on charcoal');
  assert.ok(light('SetBorderColor') > paper, rule.header + ': distinguishable outline');
}

async function generated() {
  const { readMarket } = await import('#market/snapshot.ts');
  const { renderFilter } = await import('../render/render.ts');

  return renderFilter(readMarket(JSON.parse(await read('../../../pages-data/market.json'))), await read('../data/originFilter.filter')).filter;
}

for (const [label, source] of Object.entries({ exported: () => exported, generated })) {
  test(label + ': delirium liquids use neutral silver below jackpot and keep tier signals', async () => {
    const { rules } = parseFilter(await source());
    const liquids = rules.filter((r) => r.enabled && /^Show # Market tier \w+ \| Delirium$/u.test(r.header));
    const names = liquids.flatMap((r) => tags(r, 'BaseType'));

    assert.ok(names.includes('Liquid Paranoia') && names.includes('Concentrated Liquid Isolation'));
    assert.ok(liquids.some((r) => /^Show # Market tier [A-F] /u.test(r.header)));

    for (const rule of liquids) {
      const tier = rule.header.split(' ')[4];
      if (/^S+$/u.test(tier)) {
        const other = rules.find((r) => r.header.startsWith('Show # Market tier ' + tier + ' | ') && !r.header.endsWith('| Delirium') && command(r, 'Class') !== '== "Pinnacle Keys"');
        assert.ok(other);

        for (const key of ['SetTextColor', 'SetBorderColor', 'SetBackgroundColor', 'SetFontSize', 'PlayAlertSound', 'PlayEffect', 'MinimapIcon'])
          assert.equal(command(rule, key), command(other, key));

        continue;
      }

      silver(rule);
      assert.equal(command(rule, 'SetFontSize'), '36');
      assert.equal(command(rule, 'PlayAlertSound'), tier === 'A' ? '2 85' : tier === 'B' ? '2 55' : '');
      if (['A', 'B', 'C'].includes(tier)) assert.match(command(rule, 'MinimapIcon'), /^\d+ \w+ Moon$/u);
    }
  });
}
