// Only the supported economy snapshots are used for pricing. Never fetch a profile URL.
export type Profile = { url: string, league?: string, character: string };
export type Gear = { name: string, base: string, rarity: string, details: string, slots: string[], quantity: number };
type Quote = { name: string, base: string, price: number, listings: number };
export type PriceBook = { league: string, fetchedAt: string, items: Quote[] };
export type Row = Gear & { price?: number, reason?: 'league' | 'unquoted' | 'variant' };
export const inputLimit = 2_000_000;
const xmlLimit = 4_000_000;

const hasControl = (value: string): boolean => Array.from(value).some(char => char.charCodeAt(0) < 32);
const safeSegment = (part: string): boolean => part.length > 0 && part.length <= 160 && !hasControl(part) && !part.includes('/') && !part.includes('\\') && part !== '.' && part !== '..';

export function profileLink(value: string): Profile | undefined {
  if (value.length > 2048 || hasControl(value) || value.includes('\\')) return;

  try {
    const url = new URL(value.trim());
    if (url.origin !== 'https://poe.ninja' || url.username !== '' || url.password !== '') return;

    const parts = url.pathname.replace(/\/$/u, '').split('/').slice(1).map(decodeURIComponent);
    if (parts[0] !== 'poe2' && /^[a-z]{2}(?:-[a-z]{2})?$/iu.test(parts[0])) parts.shift();

    if (parts[0] !== 'poe2') return;

    if (parts.length === 3 && parts[1] === 'pob' && /^[a-zA-Z0-9_-]{1,100}$/u.test(parts[2])) {
      return { url: 'https://poe.ninja/poe2/pob/' + parts[2], character: 'PoB ' + parts[2] };
    }

    if (parts.length !== 6) return;

    const [game, kind, a, b, c, d] = parts;
    const isProfile = kind === 'profile' && c === 'character';
    if (!isProfile && !(kind === 'builds' && b === 'character')) return;

    if (![a,b,c,d].every(safeSegment)) return;

    return { url: 'https://poe.ninja/' + [game,kind,a,b,c,d].map(encodeURIComponent).join('/'), league: isProfile ? b : a, character: d };
  } catch { return; }
}

export async function exportXml(source: string): Promise<string> {
  const text = source.trim();
  if (!text || text.length > xmlLimit) throw new Error('invalid');

  if (text.startsWith('<')) return text;

  if (text.length > inputLimit || !/^[\w+/=-]+$/u.test(text)) throw new Error('invalid');

  const raw = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const chunks: string[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      size += value.byteLength;
      if (size > xmlLimit) throw new Error('oversize');

      chunks.push(decoder.decode(value, { stream: true }));
    }

    chunks.push(decoder.decode());

    return chunks.join('');
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function equipped(xml: string): Gear[] {
  if (xml.length > xmlLimit || /<!DOCTYPE|<!ENTITY/iu.test(xml)) throw new Error('invalid');

  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  const items = root.querySelector(':scope > Items');
  if (root.tagName !== 'PathOfBuilding2' || !items || doc.querySelector('parsererror')) throw new Error('invalid');

  const gear = new Map<string, Gear>();
  const byId = new Map(Array.from(items.querySelectorAll(':scope > Item'), item => [item.getAttribute('id'), item]));
  const sets = Array.from(items.querySelectorAll(':scope > ItemSet'));
  const current = sets.find(set => set.getAttribute('id') === (items.getAttribute('activeItemSet') || '1'));
  if (sets.length && !current) throw new Error('invalid');

  const seen = new Set<string>();

  function add(id: string | null, slot: string) {
    if (!id || id === '0' || seen.has(id)) return;

    seen.add(id);
    const item = byId.get(id);
    if (item === undefined) throw new Error('invalid');

    const raw = Array.from(item.childNodes).filter(node => node.nodeType === 3 || node.nodeType === 4).map(node => node.textContent).join('').trim();
    const lines = raw.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
    const start = lines.findIndex(line => /^Rarity: /iu.test(line));
    if (start < 0 || !lines[start + 1]) throw new Error('invalid');

    const rarity = lines[start].slice(8).toUpperCase();
    const name = lines[start + 1];
    const base = ['UNIQUE','RELIC','RARE'].includes(rarity) ? lines[start + 2] || '' : name;
    // Only merge identical copies; distinct rolls remain visible shopping targets.
    const key = raw;
    const row = gear.get(key);
    if (row) {
      row.quantity += 1;
      row.slots.push(slot);
    } else {
      gear.set(key, { name, base, rarity, details: raw, slots: [slot], quantity: 1 });
    }

    if (seen.size > 300) throw new Error('oversize');
  }

  for (const slot of (current ?? items).querySelectorAll(':scope > Slot'))
    add(slot.getAttribute('itemId'), slot.getAttribute('name') || '?');

  const tree = root.querySelector(':scope > Tree');
  if (tree) {
    const specs = tree.querySelectorAll(':scope > Spec');
    const spec = specs[Number(tree.getAttribute('activeSpec') || '1') - 1];

    for (const socket of spec?.querySelectorAll(':scope > Sockets > Socket') ?? [])
      add(socket.getAttribute('itemId'), 'Jewel ' + (socket.getAttribute('nodeId') || '?'));
  }

  return [...gear.values()];
}

const slugLeague = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/gu, '');

const isQuoted = (quote: Quote): boolean => quote.listings > 0 && Number.isFinite(quote.price) && quote.price > 0;

export const sameLeague = (league: string, reference: string): boolean => slugLeague(league) !== '' && slugLeague(league) === slugLeague(reference);

export function priceGear(gear: Gear[], league: string, book: PriceBook): Row[] {
  const matchesLeague = sameLeague(league, book.league);

  return gear.map(item => {
    if (matchesLeague === false) return { ...item, reason: 'league' };

    if (item.rarity !== 'UNIQUE') return { ...item, reason: 'unquoted' };

    const matches = book.items.filter(quote => quote.name === item.name && quote.base === item.base);
    if (matches.length > 1) return { ...item, reason: 'variant' };

    const quote = matches[0];
    if (quote === undefined || !isQuoted(quote))
      return { ...item, reason: 'unquoted' };

    return { ...item, price: quote.price };
  });
}
