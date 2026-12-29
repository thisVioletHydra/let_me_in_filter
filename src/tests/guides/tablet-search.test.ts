import { offers, stashQuery, universalTabletQuery, wholeOnly } from '../../studio/guides/tablet-offers.ts';
import { dearUniques, uniqueTabletQuery } from '../../studio/guides/tablet-uniques.ts';
import { isPrefix, topRows } from '../../studio/guides/tablet-top.ts';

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

    const text = stashQuery(row);
    assert.ok(text.length <= 50, text);
    assert.equal(text.split('" "').length, row.mods.length + 1);
    assert.doesNotMatch(text, /[|#]/u);
  }
});

// The two Ritual tablets the owner showed from the game, and the pattern that lit up both.
const sells = [
  '8% увеличение редкости находимых на карте предметов',
  '16% увеличение количества получаемого опыта на карте',
  'Монстры, принесенные в жертву на алтарях Ритуала на карте, даруют увеличенное на 30% количество дани',
  'Награды Ритуала на карте с увеличенным на 57% шансом могут оказаться предзнаменованиями',
];
const junk = [
  '7% увеличение размера групп монстров на карте',
  '15% увеличение количества получаемого опыта на карте',
  '39% увеличение количества находимых на карте путевых камней',
  'Монстры, возрожденные у алтарей Ритуала на карте, с увеличенным на 38% шансом могут стать редкими',
];

// The game search: every quoted group has to match some line of the item.
function lights(query: string, lines: string[]) {
  return Array.from(query.matchAll(/"([^"]+)"|([^\s"]+)/gu), part => new RegExp(part[1] ?? part[2], 'iu'))
    .every(term => lines.some(line => term.test(line)));
}

test('Ritual searches light up the tablet that sells and skip the junk one', () => {
  const ritual = data.guide.ranks.find(rank => rank.type === 'Ritual Tablet')!.regex.RU;

  for (const query of [ritual, universalTabletQuery('RU')]) {
    assert.ok(lights(query, ['Плитка Ритуала', ...sells]), query);
    assert.equal(lights(query, ['Плитка Ритуала', ...junk]), false, query);
  }
});

test('every search fits the game field', () => {
  const queries = data.guide.ranks.flatMap(rank => Object.values(rank.regex)).filter(Boolean);

  for (const query of [...queries, universalTabletQuery('RU'), universalTabletQuery('EN')])
    assert.ok(query.length <= 250, query);
});

test('every ranked property has its English game wording', () => {
  for (const mod of offers.flatMap(row => row.mods)) assert.match(mod.stat, /^[A-Za-z ]+$/u);
});

test('the expensive list stays within two prefixes and two suffixes and lights its own tablet', () => {
  for (const [index, row] of topRows.entries()) {
    assert.ok(index === 0 || topRows[index - 1].times >= row.times);
    assert.ok(row.mods.filter(mod => isPrefix(mod.stat)).length <= 2);
    assert.ok(row.mods.filter(mod => !isPrefix(mod.stat)).length <= 2);

    for (const query of Object.values(row.regex)) assert.ok(query.length <= 250, query);
  }
});

test('the common search lights wanted pairs and not their halves', () => {
  const runic = 'Веризиевые реликты с +30% шансом получить дополнительное руническое свойство';
  const random = 'Карта обладает 1 дополнительными случайными свойствами';

  assert.ok(lights(universalTabletQuery('RU'), ['Плитка Экспедиции', runic, random]));
  assert.ok(lights(universalTabletQuery('RU'), ['Заражённая плитка', random]));
  assert.equal(lights(universalTabletQuery('RU'), ['Плитка Экспедиции', runic]), false);
  assert.equal(lights(universalTabletQuery('RU'), ['Плитка Ритуала', random]), false);
});

// The tablet the owner showed: the search lit it, the trade asked 1 Chaos.
test('the common search skips the cheap Verisium mods', () => {
  const cheap = {
    EN: ['Expedition Tablet', '33% increased Gold found in Map', '8% increased Rarity of Items found in Map', 'Map contains 18% increased number of Runic Monster Markers', 'Monsters from Verisium Remnants drop 25% increased Verisium'],
    RU: ['Табличка Экспедиции', '25% увеличение количества веризия, выпадающего из монстров веризиевых реликтов'],
  };

  for (const lang of ['EN', 'RU'] as const)
    assert.equal(lights(universalTabletQuery(lang), cheap[lang]), false, lang);

  // A runic modifier is only worth something in a pair.
  assert.equal(lights(universalTabletQuery('EN'), ['Expedition Tablet', 'Verisium Remnants have +30% chance to add an additional Runic Modifier in Map']), false);
  assert.ok(lights(universalTabletQuery('EN'), ['Expedition Tablet', 'Expeditions have +35% Surpassing chance to contain an additional Verisium Remnant']));
});

test('the unique search names every dear unique and no ordinary tablet', () => {
  assert.ok(dearUniques.length > 0);
  assert.ok(dearUniques.every(item => item.RU), 'a dear unique has no Russian name');

  for (const lang of ['EN', 'RU'] as const) {
    assert.ok(uniqueTabletQuery(lang).length <= 250);

    for (const item of dearUniques)
      assert.ok(lights(uniqueTabletQuery(lang), [item[lang]]), item[lang]);
  }

  assert.equal(lights(uniqueTabletQuery('EN'), ['Irradiated Tablet', ...common.map(mod => mod.en)]), false);
  assert.equal(lights(uniqueTabletQuery('RU'), ['Заражённая плитка', ...junk]), false);
});

test('the whole-tablet filter fits every search and skips a used tablet', () => {
  for (const lang of ['EN', 'RU'] as const) {
    const queries = [universalTabletQuery(lang), ...data.guide.ranks.map(rank => rank.regex[lang]), ...topRows.map(row => row.regex[lang])];

    for (const query of queries.filter(Boolean))
      assert.ok(wholeOnly(query, lang, true).length <= 250, query);
  }

  for (const [lang, line] of [['EN', '# uses remaining'], ['RU', 'Осталось зарядов: #']] as const) {
    const query = wholeOnly('"x"', lang, true);
    assert.ok(lights(query, ['x', line.replace('#', '10')]) && lights(query, ['x', line.replace('#', '18')]));
    assert.equal(lights(query, ['x', line.replace('#', '9')]), false);
  }
});

test('each Temple property search finds its own line only', () => {
  const temple = data.own['Temple Tablet'];
  const russian = [
    '7% шанс получения дополнительного кристала от маяков ваал на карте',
    '20% увеличение размера групп монстров вокруг маяков ваал на карте',
    '1 дополнительные группы монстров вокруг маяков ваал на карте',
    '40% шанс появления дополнительных групп монстров вокруг маяков ваал на карте',
    'Маяки ваал на карте с увеличенным на 30% шансом могут призвать дополнительных монстров',
    '15% шанс добавить уникального монстра маяков ваал на карту',
    'Сундуки маяков ваал на карте с увеличенным на 40% шансом будут редкими',
  ];

  for (const mod of temple) {
    assert.equal(temple.filter(other => new RegExp(mod.search.EN, 'iu').test(other.en.replaceAll('#', '1'))).length, 1, mod.search.EN);
    assert.equal(russian.filter(line => new RegExp(mod.search.RU, 'iu').test(line)).length, 1, mod.search.RU);
  }
});
