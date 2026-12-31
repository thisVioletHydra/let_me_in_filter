import { judgeResearch, researchOf } from '../research.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import research from '../data/farm-research.json' with { type: 'json' };
import strategies from '../data/farm-strategies.json' with { type: 'json' };
import runs from '../data/farm-runs.json' with { type: 'json' };

test('every route has its research recorded under its own title and source evidence', () => {
  const routes = strategies.flatMap(mechanic => mechanic.guides.map(guide => mechanic.id + '/' + guide.title));
  assert.deepEqual(Object.keys(research).sort(), routes.sort());

  for (const route of routes) {
    const proof = researchOf(route);
    assert.ok(proof.level > 0, route);

    for (const source of proof.sources) {
      assert.equal(new URL(source.url).protocol, 'https:', route);
      assert.ok(source.by.trim() && source.date?.trim() && source.evidence?.trim(), route + ': ' + source.url);
    }
  }

  assert.equal(researchOf('none').level, 0);
});

test('earnings badges require a measured financial source for their actual route', () => {
  for (const mechanic of strategies) {
    for (const guide of mechanic.guides) {
      if (!('income' in guide) || guide.income === undefined) continue;

      const income = guide.income as { divh: number, url: string, note: string, date: string };
      assert.ok(Number.isFinite(income.divh) && income.note && income.date, guide.title);
      assert.ok(researchOf(mechanic.id + '/' + guide.title).sources.some(source => source.kind === 'measure' && source.url === income.url), guide.title);
    }

    if (mechanic.verdict.value === 'works')
      assert.ok(mechanic.guides.some(guide => researchOf(mechanic.id + '/' + guide.title).level === 3), mechanic.id);
  }
});

test('descriptions and author reports do not become a profit measurement by repetition', () => {
  const base = { by: 'Example', url: 'https://example.com/', date: '01.01.2026', evidence: 'A player report' };
  assert.equal(judgeResearch({ sources: [{ ...base, kind: 'general' }] }).level, 1);
  assert.equal(judgeResearch({ sources: [{ ...base, kind: 'author' }, { ...base, kind: 'author' }] }).level, 2);
  assert.equal(judgeResearch({ sources: [{ ...base, kind: 'measure' }] }).level, 3);
  assert.equal(judgeResearch({ sources: [{ ...base, kind: 'measure' }], draft: 'Missing proof' }).level, 1);
});

test('published author cards provide a direct source and sample', () => {
  for (const collection of Object.values(runs)) {
    for (const entry of collection as { url?: string, video?: string, income: string, sample: string, how: string, author: string, date: string }[]) {
      assert.ok(entry.url || entry.video);
      if (entry.url) assert.equal(new URL(entry.url).protocol, 'https:');

      assert.ok(entry.income && entry.sample && entry.how && entry.author && entry.date);
    }
  }
});
