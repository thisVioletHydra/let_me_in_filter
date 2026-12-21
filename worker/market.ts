import { fetchMarket } from '#market/snapshot';

type Env = {
  PRICES: {
    put(key: string, value: string, options: { metadata: { etag: string } }): Promise<void>,
    getWithMetadata(key: string): Promise<{ value: string | null, metadata: { etag: string } | null }>,
  },
};

const key = 'market.json';

async function scheduled(_event: unknown, env: Env): Promise<void> {
  const market = await fetchMarket();
  const names = new Set(market.quotes.map((quote) => quote.name));

  for (const currency of ['Chaos Orb', 'Exalted Orb', 'Divine Orb']) {
    if (!names.has(currency))
      throw new Error(`Missing ${currency}`);
  }

  await env.PRICES.put(key, JSON.stringify(market), { metadata: { etag: `"${market.fetchedAt}"` } });
}

async function serve(request: Request, env: Env): Promise<Response> {
  if (new URL(request.url).pathname !== '/market.json')
    return new Response(null, { status: 404 });

  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });

  const { value, metadata } = await env.PRICES.getWithMetadata(key);

  if (!value || !metadata)
    return new Response(null, { status: 503 });

  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=60',
    'Content-Type': 'application/json',
    ETag: metadata.etag,
  };

  // Cloudflare may weaken ETags when compressing a response.
  const validators = request.headers.get('If-None-Match')?.split(',') ?? [];
  if (validators.some((tag) => tag.trim().replace(/^W\//u, '') === metadata.etag || tag.trim() === '*'))
    return new Response(null, { status: 304, headers });

  return new Response(request.method === 'HEAD' ? null : value, { headers });
}

export default { fetch: serve, scheduled };
