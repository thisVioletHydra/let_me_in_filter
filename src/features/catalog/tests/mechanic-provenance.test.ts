import { parseFilter, command, tags } from '#filter/core/studio.ts';
import { catalogItems } from '#shared/catalog/catalog.ts';
import { slug } from '#shared/catalog/slug.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';
import { renderFilter } from '#filter/render/render.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

// Catalog provenance is independent of the exchange feed's broad Omen/Fragment classes.
// https://poe2db.tw/us/Abyss
// https://poe2db.tw/us/Medveds_Saga
// https://poe2db.tw/us/Breach
// https://poe2db.tw/us/Wombgifts
const provenance = {
  abyss: ['Omen of Light', 'Omen of Abyssal Echoes', 'Omen of Dextral Necromancy', 'Omen of Sinistral Necromancy', 'Omen of Putrefaction', 'Omen of the Blackblooded', 'Omen of the Liege', 'Omen of the Sovereign', 'Preserved Rib', "Amanamu's Gaze"],
  expedition: ["Medved's Saga", "Uhtred's Saga", "Olroth's Saga", "Vorana's Saga", 'Expedition Logbook', 'Perfect Flux'],
  ritual: ['Omen of Whittling', 'Omen of Dextral Annulment', 'Omen of Sinistral Annulment'],
  delirium: ['Liquid Paranoia', 'Concentrated Liquid Isolation'],
  breach: ['Breachstone', 'Breach Splinter', 'Flesh Catalyst'],
};
const wombgifts = ['Lavish Wombgift', 'Ornate Wombgift', 'Banded Wombgift', 'Signet Wombgift', 'Revelatory Wombgift'];
const read = (path: string) => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
const published = parseFilter(await read('../../../../pages-data/let_me_in.filter')).rules;
const fallback = await read('../../../filter/data/originFilter.filter');

test('mechanic-specific currency is classified by provenance rather than generic Omen exchange classes', () => {
  const catalog = catalogItems(published);

  for (const [expected, names] of Object.entries(provenance)) {
    for (const name of names) {
      const matches = catalog.filter((item) => item.name === name);

      assert.equal(matches.length, 1, name + ': exactly one card');
      assert.equal(slug(matches[0].group), 'mechanics', name);
      assert.equal(slug(matches[0].label), expected, name);
    }
  }
});

test('all five Genesis Tree gift variants are accessible under womb-gifts', () => {
  const catalog = catalogItems(published);

  for (const base of wombgifts) {
    const matches = catalog.filter((item) => item.name === base);

    assert.equal(matches.length, 1, base);
    assert.equal(slug(matches[0].group), 'mechanics', base);
    assert.equal(slug(matches[0].label), 'womb-gifts', base);
  }
});

function assertSeen(rules: typeof published) {
  for (const base of wombgifts) {
    for (const areaLevel of [1, 40, 70, 75, 79, 85, 100]) {
      const { rule, overrides } = previewDrop(rules, {
        base,
        itemClass: 'Wombgifts',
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

      assert.match(rule.header, /^Show/u, base + ': area ' + areaLevel);
      const matched = rules.find((entry) => entry.id === overrides.at(-1));

      assert.ok(matched, base + ': matching source rule');
      assert.ok(tags(matched, 'BaseType').includes(base) || command(matched, 'Class').includes('Wombgifts'), base + ': explicit gift rule, not generic fallback');
      assert.equal(command(matched, 'AreaLevel'), '', base + ': no area restriction');
      assert.ok(Number(command(rule, 'SetFontSize')) >= 20, base + ': explicit visible label');
    }
  }
}

test('all five published wombgift labels are visible even in high tier maps', () => assertSeen(published));
test('wombgifts remain visible with cheap or missing price quotes', () => {
  for (const divines of [undefined, 0.00001, 50]) {
    const market = {
      league: 'Test',
      fetchedAt: '2027-01-02T00:00:00Z',
      quotes: divines === undefined ? [] : wombgifts.map((name) => ({ name, category: 'Breach', divines })),
    };
    const rules = parseFilter(renderFilter(market, fallback).filter).rules;

    assertSeen(rules);
  }
});
