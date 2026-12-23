const api = 'https://poe.ninja/poe2/api/economy/';
const categories = [
  'Currency',
  'Fragments',
  'Abyss',
  'UncutGems',
  'LineageSupportGems',
  'Essences',
  'SoulCores',
  'Idols',
  'Runes',
  'Ritual',
  'Expedition',
  'Delirium',
  'Breach',
  'Verisium',
  'Forgemarks',
] as const;

const removed = new Set([
  'Lesser Vision Rune',
  'Vision Rune',
  'Greater Vision Rune',
  'Perfect Vision Rune',
  'Omen of Chaotic Rarity',
  'Omen of Chaotic Quantity',
  'Omen of Chaotic Monsters',
  'Omen of Chaotic Effectiveness',
  'Brutus\' Brain',
]);

export type Quote = { name: string, divines: number, gemLevel?: number, category?: string };
export type Market = { league: string, fetchedAt: string, quotes: Quote[], referenceCurrency?: 'chaos' | 'exalted' };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function name(value: unknown): value is string {
  return typeof value === 'string' && value.trim() === value && value.length > 0
    && !/["\\\r\n\t]/u.test(value);
}

export async function request(endpoint: string, query?: URLSearchParams): Promise<unknown> {
  const url = new URL(endpoint, api);
  if (query)
    url.search = query.toString();

  const response = await fetch(url, {
    headers: {
      'accept': 'application/json',
      'user-agent': 'let_me_in_filter (https://github.com/thisVioletHydra/let_me_in_filter)',
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok)
    throw new Error(`poe.ninja ${response.status} for ${url.pathname}${url.search}`);

  return response.json();
}

export function exchangeQuotes(payload: unknown, category: string): Quote[] {
  if (record(payload) === false || record(payload.core) === false)
    throw new Error(`Unexpected poe.ninja exchange response for ${category}`);

  if (Array.isArray(payload.lines) === false || Array.isArray(payload.items) === false) {
    throw new Error(`Unexpected poe.ninja exchange response for ${category}`);
  }

  const { core } = payload;
  const divineRate = core.primary === 'divine' ? 1 : record(core.rates) && core.rates.divine;
  if (positiveNumber(divineRate) === false)
    throw new Error(`Missing Divine Orb exchange rate for ${category}`);

  const names = new Map<string, string>();

  for (const item of payload.items) {
    if (record(item) && typeof item.id === 'string' && name(item.name))
      names.set(item.id, item.name);
  }

  const quotes: Quote[] = [];

  for (const line of payload.lines) {
    if (!record(line) || typeof line.id !== 'string' || !positiveNumber(line.primaryValue))
      continue;

    const display = names.get(line.id);
    if (display === undefined || removed.has(display))
      continue;

    const level = /^(Uncut (?:Skill|Spirit|Support) Gem) \(Level (\d+)\)$/u.exec(display);
    const divines = line.primaryValue * divineRate;
    if (positiveNumber(divines) === false)
      continue;

    if (level) {
      const gemLevel = Number(level[2]);
      if (gemLevel >= 1 && gemLevel <= 20)
        quotes.push({ name: level[1], gemLevel, divines, category });
    } else if (!display.includes(' (') || /^Thaumaturgic Flux \(Level \d+\)$/u.test(display)) {
      quotes.push({ name: display, divines, category });
    }
  }

  if (payload.lines.length && !quotes.length) {
    throw new Error(`No usable exchange quotes for ${category}`);
  }

  if (category === 'Currency' && !quotes.some((quote) => quote.name === 'Divine Orb')) {
    quotes.push({ name: 'Divine Orb', divines: 1, category });
  }

  return quotes;
}

export async function fetchMarket(
  requestedLeague?: string,
  onExchange?: (payload: unknown) => void,
): Promise<Market> {
  const leagues = await request('leagues');
  if (!Array.isArray(leagues))
    throw new Error('Unexpected poe.ninja league response');

  const first: unknown = leagues[0];
  const league = requestedLeague ?? (record(first) ? first.id : undefined);
  if (!name(league) || !leagues.some((entry) => record(entry) && entry.id === league)) {
    throw new Error(`Unavailable PoE 2 economy league: ${requestedLeague ?? '(default)'}`);
  }

  let referenceCurrency: Market['referenceCurrency'];
  const quotes: Quote[] = [];

  for (let index = 0; index < categories.length; index += 4) {
    const batch = await Promise.all(categories.slice(index, index + 4).map(async (type) => {
      const query = new URLSearchParams({ league, type });
      const payload = await request('exchange/current/overview', query);
      onExchange?.(payload);
      if (type === 'Currency' && record(payload) && record(payload.core)) {
        const reference = payload.core.secondary;
        if (reference === 'chaos' || reference === 'exalted')
          referenceCurrency = reference;
      }

      return exchangeQuotes(payload, type);
    }));

    for (const group of batch) quotes.push(...group);
  }

  return { league, fetchedAt: new Date().toISOString(), quotes, referenceCurrency };
}

// poe.ninja drops an item nobody traded lately; it keeps its last known price instead of falling out of the tiers.
export function keepMissing(market: Market, previous: Market): Market {
  if (market.league !== previous.league)
    return market;

  const key = ({ category, name: item, gemLevel }: Quote) => JSON.stringify([category, item, gemLevel]);
  const present = new Set(market.quotes.map(key));

  return { ...market, quotes: [...market.quotes, ...previous.quotes.filter((quote) => !present.has(key(quote)))] };
}

export function readMarket(value: unknown): Market {
  if (record(value) === false || name(value.league) === false || typeof value.fetchedAt !== 'string')
    throw new Error('Invalid market snapshot');

  if (Number.isFinite(Date.parse(value.fetchedAt)) === false || Array.isArray(value.quotes) === false) {
    throw new Error('Invalid market snapshot');
  }

  const quotes = value.quotes.map((quote): Quote => {
    if (!record(quote) || !name(quote.name) || !positiveNumber(quote.divines)) {
      throw new Error('Invalid quote in market snapshot');
    }

    const { gemLevel } = quote;
    const category = name(quote.category) && /^[A-Za-z]+$/u.test(quote.category) ? quote.category : undefined;
    if (gemLevel === undefined)
      return { name: quote.name, divines: quote.divines, ...(category === undefined ? {} : { category }) };

    if (!positiveNumber(gemLevel) || !Number.isSafeInteger(gemLevel) || gemLevel > 20)
      throw new Error('Invalid gem level');

    return { name: quote.name, divines: quote.divines, gemLevel, ...(category === undefined ? {} : { category }) };
  }).filter((quote) => !removed.has(quote.name));

  const reference = value.referenceCurrency;
  const referenceCurrency = reference === 'chaos' || reference === 'exalted' ? reference : undefined;

  return { league: value.league, fetchedAt: new Date(value.fetchedAt).toISOString(), quotes, referenceCurrency };
}
