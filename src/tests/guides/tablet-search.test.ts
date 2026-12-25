import { offers, stashQuery, universalTabletQuery } from '../../studio/guides/tablet-offers.ts';

import data from '../../data/tablet-mods.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';

const common = [...data.prefixes, ...data.suffixes];
const mods = [...common, ...data.otherPrefixes, ...data.otherSuffixes, ...Object.values(data.own).flat()];

test('tablet stash patterns match rolled English text and fit the search field', () => {
  for (const mod of mods) {
    for (const pattern of Object.values(mod.search)) {
      assert.ok(pattern.length + 2 <= 50);
      assert.doesNotMatch(pattern, /["#]/u);
      assert.ok(new RegExp(pattern, 'iu').test('') === false);
    }

    for (const roll of ['1', '100']) {
      assert.match(mod.en.replaceAll('#', roll), new RegExp(mod.search.EN, 'iu'));
    }
  }
});

test('ranked tablet queries require every property on one tablet', () => {
  assert.deepEqual(new Set(offers.map(row => row.item)), new Set(data.types.map(type => type.item)));

  for (const [index, row] of offers.entries()) {
    assert.ok(row.divines > 0 && Number.isFinite(row.divines));
    assert.ok(index === 0 || offers[index - 1].divines >= row.divines);
    assert.equal(row.prices.length, 5);
    assert.ok(row.mods.length === 1 || row.mods.length === 2);
    const { query } = JSON.parse(new URL(row.url).searchParams.get('q') ?? '{}');
    assert.equal(query.type, row.item);
    assert.equal(query.status.option, 'securable');
    assert.equal(query.stats[0].type, 'and');
    assert.deepEqual(query.stats[0].filters.map((stat: { id: string }) => stat.id), row.mods.map(mod => 'explicit.stat_' + mod.id));

    for (const lang of ['EN', 'RU'] as const) {
      const text = stashQuery(row, lang);
      assert.ok(text.length <= 50, text);
      assert.equal(text.split('" "').length, row.mods.length + 1);
      assert.doesNotMatch(text, /[|#]/u);
    }
  }
});

test('one stash query finds every ranked combination within 250 characters', () => {
  for (const language of ['EN', 'RU'] as const) {
    const query = universalTabletQuery(language);
    assert.ok(query.length <= 250);
    const terms = Array.from(query.matchAll(/"([^"]+)"|([^\s"]+)/gu), part => new RegExp(part[1] ?? part[2], 'iu'));
    const matches = (lines: string[]) => terms.every(term => lines.some(line => term.test(line)));

    for (const row of offers) {
      const name = language === 'EN' ? row.item : row.ru.replace('.', 'ё');
      const lines = row.mods.map(mod => {
        const standard = offers.find(entry => entry.item === row.item && entry.mods.some(other => other.id === mod.id && other.min === 0));
        const pattern = standard?.mods.find(other => other.id === mod.id)?.[language] ?? '';

        return pattern.replace('.*', ' ').replace('quantity of it', 'quantity of items');
      });

      assert.ok(matches([name, ...lines]), name);
      assert.equal(matches([name]), false);

      if (lines.length === 2 && row.item !== 'Overseer Tablet') {
        for (const line of lines) assert.equal(matches([name, line]), false, name);
      }
    }
  }
});

test('every ranked property has its English game wording', () => {
  for (const mod of offers.flatMap(row => row.mods)) assert.match(mod.stat, /^[A-Za-z ]+$/u);
});
