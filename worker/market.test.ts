import worker from './market';
import assert from 'node:assert/strict';
import test from 'node:test';

const endpoint = 'https://example.com/market.json';
const env = {
  PRICES: {
    put: async () => {
      assert.fail('A read must never refresh prices');
    },
    getWithMetadata: async () => {
      return { value: '{"quotes":[]}', metadata: { etag: '"snapshot"' } };
    },
  },
};

await test('returns JSON with a cache validator and allows the web client', async () => {
  const response = await worker.fetch(new Request(endpoint), env);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(response.headers.get('ETag'), '"snapshot"');
  assert.deepEqual(await response.json(), { quotes: [] });
});

await test('accepts strong and compressed validators without returning another body', async () => {
  for (const tag of ['"snapshot"', 'W/"snapshot"', '"other", W/"snapshot"']) {
    const request = new Request(endpoint, { headers: { 'If-None-Match': tag } });
    const response = await worker.fetch(request, env);

    assert.equal(response.status, 304);
    assert.equal(response.body, null);
  }
});

await test('only exposes reads of market.json', async () => {
  assert.equal((await worker.fetch(new Request(endpoint, { method: 'POST' }), env)).status, 405);
  assert.equal((await worker.fetch(new Request(endpoint + '/extra'), env)).status, 404);
  assert.equal((await worker.fetch(new Request(endpoint, { method: 'HEAD' }), env)).body, null);
});
