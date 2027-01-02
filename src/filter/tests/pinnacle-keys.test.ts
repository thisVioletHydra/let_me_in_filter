import { command, parseFilter, tags } from '../core/studio.ts';
import { renderFilter } from '../render/render.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

// PoE2DB lists these 13 entries under the in-game "Pinnacle Keys" class:
// https://poe2db.tw/Pinnacle_Keys
const names = [
  'Call of the Shadows',
  'Ancient Crisis Fragment',
  'Faded Crisis Fragment',
  'Weathered Crisis Fragment',
  'Primary Calamity Fragment',
  'Secondary Calamity Fragment',
  'Tertiary Calamity Fragment',
  'Origin Cradle',
  'Origin Spark',
  'Origin Core',
  "Sevira's First Signet",
  "Sevira's Second Signet",
  "Sevira's Third Signet",
  'Future Pinnacle Key',
];
const read = (name: string) => fsPromises.readFile(new URL(name, import.meta.url), 'utf8');
const fallback = await read('../data/originFilter.filter');
const published = await read('../../../pages-data/let_me_in.filter');

function preview(source: string, base: string, itemClass: string, areaLevel: number) {
  const { rules } = parseFilter(source);
  const { rule, overrides } = previewDrop(rules, {
    base,
    itemClass,
    rarity: 'Normal',
    itemLevel: areaLevel,
    areaLevel,
    gemLevel: 0,
    stack: 1,
    waystoneTier: 0,
    quality: 0,
    sockets: 0,
    identified: false,
  });
  const first = rules.find((entry) => entry.id === overrides[0]);

  return { rule, first };
}

function testGreen(source: string) {
  for (const base of names) {
    for (const area of [1, 65, 79, 85, 100]) {
      const { rule, first } = preview(source, base, 'Pinnacle Keys', area);
      const label = base + ' at area ' + area;
      assert.match(rule.header, /^Show/u, label);
      assert.ok(first && tags(first, 'Class').includes('Pinnacle Keys'), label + ': class-specific first match');
      assert.ok(Number(command(rule, 'SetFontSize')) >= 36, label + ': clearly visible font');

      const color = (key: string) => command(rule, key).split(' ').map(Number);
      const luminance = ([r, g, b]: number[]) => {
        const f = (v: number) => v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4;

        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };

      for (const key of ['SetTextColor', 'SetBorderColor']) {
        const [r, g, b, alpha] = color(key);

        // Saturated green, not yellow-green/lime and not pale mint.
        assert.ok(g >= 160 && r <= g * 0.45 && b <= g * 0.45 && alpha >= 230, label + ': true green ' + key);
      }

      const text = luminance(color('SetTextColor'));
      const background = luminance(color('SetBackgroundColor'));

      assert.ok((Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05) >= 4.5, label + ': legible colors');
      assert.match(command(rule, 'PlayEffect'), /^Green(?: |$)/u, label + ': green beam');
      assert.match(command(rule, 'MinimapIcon'), /^\d+ Green /u, label + ': green marker');
      assert.ok(command(rule, 'PlayAlertSound'), label + ': alert sound retained');
    }
  }
}

test('static and published Pinnacle Key labels are saturated green, visible and class restricted', () => {
  testGreen(fallback);
  testGreen(published);
});

test('Pinnacle Keys stay green at all prices, including missing quotes, while unrelated jackpot currency is unchanged', () => {
  for (const divines of [undefined, 0.000001, 0.01, 0.3, 1, 4, 50]) {
    const quotes = divines === undefined ? [] : names.slice(0, -1).map((name) => ({ name, category: 'Fragments', divines }));
    const source = renderFilter({
      league: 'test',
      fetchedAt: '2027-01-03T00:00:00Z',
      quotes: [...quotes, { name: 'Divine Orb', category: 'Currency', divines: 1 }, { name: 'Mirror of Kalandra', category: 'Currency', divines: 50 }],
    }, fallback).filter;

    testGreen(source);
    assert.equal(command(preview(source, 'Divine Orb', 'Stackable Currency', 85).rule, 'SetTextColor'), '255 44 0 255');
    assert.equal(command(preview(source, 'Mirror of Kalandra', 'Stackable Currency', 85).rule, 'SetTextColor'), '255 0 255 255');
  }
});
