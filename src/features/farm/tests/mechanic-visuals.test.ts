import { splitTerms } from '../mechanic-visuals.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';
import rules from '../data/mechanic-how-to.json' with { type: 'json' };
import visuals from '../data/mechanic-visuals.json' with { type: 'json' };


test('all mechanics have an actual local graphic for every step', async () => {
  assert.deepEqual(Object.keys(visuals.steps).sort(), Object.keys(rules).sort());

  for (const [id, entry] of Object.entries(rules)) {
    const icons = visuals.steps[id as keyof typeof visuals.steps];
    assert.equal(icons.length, entry.steps.length, id);

    for (const path of icons)
      await fsPromises.access(new URL('../../../../public/' + path, import.meta.url));
  }
});

test('exact Atlas passive titles use their real icon and remain separate concepts', () => {
  const text = 'Is this about me... or you? and I see your true nature now! with Simulacrum';
  const matches = splitTerms(text).filter(part => part.term);

  assert.deepEqual(matches.map(part => part.text), ['Is this about me... or you?', 'I see your true nature now!']);
  assert.ok(matches.every(part => part.term?.kind === 'node'));
  assert.ok(matches.every(part => part.term?.asset === 'farm-guides/nodes/DeliriumNotable8.webp'));
  assert.equal(splitTerms('Power Rune / Power Runestone').filter(part => part.term).length, 1);
  assert.equal(splitTerms('Feeling Lucky?').find(part => part.term)?.term?.kind, 'node');
});

test('visual glossary and actual mirror art are local WebP assets with recorded provenance', async () => {
  const paths = [
    ...Object.values(visuals.terms).map(term => term.asset),
    ...Object.values(visuals.legends).flatMap(legend => legend.cards.flatMap(card => [card.asset, ...('extraAssets' in card ? card.extraAssets ?? [] : [])])),
    ...Object.values(visuals.mirrors),
    ...Object.values(visuals.steps).flat(),
    ...['bar-bg', 'bar-fill', 'player', 'boss'].map(name => 'farm-guides/how-to/delirium-' + name + '.webp'),
  ];
  const sources = JSON.parse(await fsPromises.readFile(new URL('../../../../public/farm-guides/sources.json', import.meta.url), 'utf8')) as { files: Record<string, string> };
  const origins = sources.files;

  for (const path of new Set(paths)) {
    const file = await fsPromises.readFile(new URL('../../../../public/' + path, import.meta.url));
    assert.equal(file.subarray(8, 12).toString(), 'WEBP', path);
    if (path.startsWith('farm-guides/how-to/'))
      assert.match(origins[path.replace('farm-guides/', '')] ?? '', /^https:\/\//u, path);
  }

  assert.deepEqual(Object.keys(visuals.mirrors).sort(), ['gold', 'neutral', 'purple', 'red', 'teal']);
});
