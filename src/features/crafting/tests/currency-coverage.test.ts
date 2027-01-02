import { currencyReference } from '../currency-reference.ts';

import descriptions from '../../../shared/data/item-descriptions.en.json' with { type: 'json' };
import sim from '../data/craft-sim.json' with { type: 'json' };
import audit from '../data/currency-coverage.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';

void test('all equipment essences and alloys in the item text snapshot are accounted for by name', () => {
  const present = new Set(sim.essences.map(entry => entry.name));
  const expected = Object.keys(descriptions).filter(name => /(?:Essence| Alloy$)/u.test(name) && !/Omen|Distilled/u.test(name));

  assert.ok(expected.length >= 97);
  assert.deepEqual(expected.filter(name => !present.has(name)), []);
});

void test('coverage records refer to distinct real item texts and sourced statuses', () => {
  assert.equal(new Set(audit.records.map(row => row.name)).size, audit.records.length);

  for (const row of audit.records) {
    assert.ok(Object.hasOwn(descriptions, row.name), row.name);
    assert.ok(row.source.startsWith('https://poe2db.tw/us/'));
    assert.ok(row.status && row.note);
  }

  for (const [name, reason] of Object.entries(currencyReference)) {
    assert.ok(['unsupported', 'guide-only'].includes(audit.records.find(row => row.name === name)?.status ?? ''), name);
    assert.match(reason.ru, /Только справка/u);
    assert.match(reason.en, /Reference only/u);
  }
});
