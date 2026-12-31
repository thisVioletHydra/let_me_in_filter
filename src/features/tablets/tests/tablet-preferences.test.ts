import { defaultTabletPreferences, readTabletPreferences } from '../tablet-preferences.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('tablet preferences retain explicit false and zero independent of game or site language', () => {
  const selected = {
    whole: true,
    selected: 'Breach Tablet',
    count: 2,
    descending: false,
    offersOpen: true,
    modsOpen: true,
    othersOpen: true,
    sourcesOpen: true,
  };

  assert.deepEqual(readTabletPreferences(JSON.stringify(selected)), selected);
  assert.deepEqual(readTabletPreferences(JSON.stringify(defaultTabletPreferences)), defaultTabletPreferences);
  assert.deepEqual(readTabletPreferences('{"language":"RU"}'), defaultTabletPreferences);
});

test('tablet preferences recover each valid field from a partial or malformed record', () => {
  for (const raw of [null, 'null', '[]', 'true', '{', '1'])
    assert.deepEqual(readTabletPreferences(raw), defaultTabletPreferences);

  assert.deepEqual(readTabletPreferences('{"language":"FR","whole":"false","selected":"__proto__","count":6,"descending":false,"offersOpen":true,"modsOpen":1}'), {
    ...defaultTabletPreferences,
    descending: false,
    offersOpen: true,
  });
});
