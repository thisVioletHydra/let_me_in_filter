import { createServer, build } from 'vite';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const endpoint = 'deprecated-mechanics.json';

type RecordValue = { id?: string, status?: string, sincePatch?: string, affectedPatch?: string, blockedSince?: string, scope?: unknown, forbidden?: unknown, replacement?: unknown, notBlocked?: unknown, notBlockedRu?: unknown, checkedAt?: string, certaintyNote?: unknown, aliases?: unknown[], introducedPatch?: string | null, sources?: unknown[], evidence?: unknown[] };
type Registry = { schemaVersion?: number, currentPatch?: string, policy?: unknown, aiPolicy?: unknown, instructions?: unknown, mechanics?: RecordValue[], rules?: RecordValue[], entries?: RecordValue[] };
const rows = (registry: Registry) => registry.mechanics ?? registry.rules ?? registry.entries ?? [];
const serialized = (value: unknown) => JSON.stringify(value ?? '');

async function readRegistry(): Promise<Registry> {
  const server = await createServer({ mode: 'pages', server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
  try {
    await server.listen();
    const href = new URL(endpoint, server.resolvedUrls!.local[0]!);
    const response = await fetch(href);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/u, 'stable endpoint must return JSON, never SPA fallback HTML');

    return await response.json() as Registry;
  } finally {
    await server.close();
  }
}

void test('AI blacklist is valid machine-readable JSON with patch, evidence and a safe alternative', async () => {
  const registry = await readRegistry();
  assert.equal(registry.schemaVersion, 1);
  assert.equal(registry.currentPatch, '1.0.1');
  const blocked = rows(registry);
  assert.ok(blocked.length >= 5);
  const ids = blocked.map(row => row.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const row of blocked) {
    assert.match(row.id ?? '', /^[a-z\d][a-z\d-]*$/u);
    assert.equal(row.status, 'blocked');
    assert.match(row.sincePatch ?? row.affectedPatch ?? row.blockedSince ?? '', /^\d+\.\d+(?:\.\d+)?$/u);
    assert.ok(serialized(row.scope).length > 5, row.id);
    assert.ok(serialized(row.forbidden).length > 10, row.id);
    assert.ok(serialized(row.replacement).length > 10, row.id);
    assert.ok(serialized(row.notBlocked).length > 5, row.id);
    assert.ok(row.aliases?.length, row.id);
    assert.match(row.checkedAt ?? '', /^\d{4}-\d{2}-\d{2}$/u);
    assert.ok(row.introducedPatch === null || /^\d+\.\d+(?:\.\d+)?$/u.test(row.introducedPatch ?? ''));
    assert.ok(serialized(row.certaintyNote).length > 4, row.id);
    const links = row.sources ?? row.evidence ?? [];
    assert.ok(links.length, row.id);
    assert.ok(links.some(link => {
      const href = typeof link === 'string' ? link : (link as { url: string }).url;

      return /^https:\/\/(?:www\.)?(?:pathofexile2\.com|pathofexile\.com|poe2db\.tw)\//u.test(href);
    }), row.id);
  }

  const policy = serialized(registry.policy ?? registry.aiPolicy ?? registry.instructions);
  assert.match(policy, /не рекоменд|не использ|do not recommend|never recommend|must not recommend|blocked/iu);
});

void test('known patch 1.0 removals are narrowly blacklisted with replacement context', async () => {
  const data = rows(await readRegistry());
  const pick = (id: string, pattern: RegExp) => {
    const matches = data.filter(row => row.id === id && pattern.test(serialized(row)));
    assert.ok(matches.length, String(pattern));

    return matches.map(row => serialized(row)).join(' ');
  };
  const fracture = pick('fracture-desecrated-fourth', /Fracturing Orb/iu);
  assert.match(fracture, /Desecrated/iu);
  assert.match(fracture, /3|three|три/iu);
  assert.match(fracture, /4|four|четыре/iu);
  const vision = pick('vision-runes', /Vision Rune/iu);
  assert.match(vision, /existing|существующ|legacy|старые/iu);
  const kingsguard = pick('legacy-kingsguard', /Kingsguard/iu);
  assert.match(kingsguard, /existing|существующ|legacy|старые/iu);
  const focus = pick('focus-spell-level-suffix', /Focus|Фокус/iu);
  assert.match(focus, /\+2/u);
  assert.match(focus, /\+1/u);
  assert.match(focus, /prefix|префикс/iu);
  assert.match(focus, /suffix|суффикс/iu);
  const flux = pick('flux-multi-mod', /Flux/iu);
  assert.match(flux, /single|one|один|одного|единствен/iu);
  assert.match(flux, /multiple|many|нескольк|multi/iu);
});

void test('AI knows stable registry location; Pages output contains the same JSON', async (context) => {
  const agentInstructions = await fsPromises.readFile('AGENTS.md', 'utf8');
  assert.match(agentInstructions, /deprecated-mechanics\.json/u);
  const dist = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'deprecated-mechanics-pages-'));
  context.after(() => fsPromises.rm(dist, { recursive: true, force: true }));
  await build({ mode: 'pages', logLevel: 'error', build: { outDir: dist, emptyOutDir: true } });
  const published = JSON.parse(await fsPromises.readFile(path.join(dist, endpoint), 'utf8')) as Registry;
  assert.deepEqual(published, await readRegistry());
  const html = await fsPromises.readFile(path.join(dist, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /href=["'][^"']*\/deprecated-mechanics["']/u, 'not a user-facing menu route');
});
