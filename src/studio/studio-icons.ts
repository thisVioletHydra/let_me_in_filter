import { fetchMarket } from '#market/snapshot';

import fsPromises from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import buffer from 'node:buffer';
import child_process from 'node:child_process';
import crypto from 'node:crypto';
import url from 'node:url';
import util from 'node:util';

const directory = new URL('../../public/item-icons/', import.meta.url);
const userAgent = 'let_me_in_filter (https://github.com/thisVioletHydra/let_me_in_filter)';
const origins = new Set(['https://assets.poe.ninja', 'https://web.poecdn.com']);
const encodeWebp = util.promisify(child_process.execFile);
const extensions = new Set(['.png', '.webp', '.jpg', '.jpeg']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function collect(payload: unknown, entries: Map<string, URL>): void {
  if (!isRecord(payload) || !Array.isArray(payload.items))
    return;

  const items: unknown[] = payload.items;
  const coreItems: unknown[] = isRecord(payload.core) && Array.isArray(payload.core.items) ? payload.core.items : [];

  for (const item of [...coreItems, ...items]) {
    if (!isRecord(item) || typeof item.name !== 'string' || typeof item.image !== 'string')
      continue;

    const url = URL.parse(item.image);
    if (!url || !origins.has(url.origin) || !extensions.has(path.extname(url.pathname)))
      continue;

    const level = /^(Uncut (?:Skill|Spirit|Support) Gem) \(Level \d+\)$/u.exec(item.name);
    const key = level?.[1] ?? item.name;
    if (!entries.has(key))
      entries.set(key, url);
  }
}

async function store(url: URL, filename: string): Promise<boolean> {
  const destination = new URL(filename, directory);
  try {
    await fsPromises.access(destination);

    return false;
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT'))
      throw error;
  }

  const response = await fetch(url, {
    headers: { 'user-agent': userAgent, 'accept': 'image/webp,image/png,image/jpeg' },
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
    throw new Error(`${response.status} ${url.pathname}`);
  }

  const bytes = buffer.Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 2_000_000)
    throw new Error(`Unexpected image size: ${url.pathname}`);

  await writeFile(filename, await toWebp(bytes));

  return true;
}

async function toWebp(bytes: buffer.Buffer): Promise<buffer.Buffer> {
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')
    return bytes;

  const temporary = new URL(`${crypto.randomUUID()}.tmp`, directory);
  try {
    await fsPromises.writeFile(temporary, bytes, { flag: 'wx' });
    const { stdout } = await encodeWebp('cwebp', ['-quiet', '-lossless', url.fileURLToPath(temporary), '-o', '-'], {
      encoding: 'buffer',
      maxBuffer: 4_000_000,
      timeout: 12_000,
    });

    return stdout;
  } finally {
    await fsPromises.rm(temporary, { force: true });
  }
}

async function writeFile(filename: string, content: string | Uint8Array): Promise<void> {
  const temporary = new URL(`${crypto.randomUUID()}.tmp`, directory);
  try {
    await fsPromises.writeFile(temporary, content, { flag: 'wx' });
    await fsPromises.rename(temporary, new URL(filename, directory));
  } finally {
    await fsPromises.rm(temporary, { force: true });
  }
}

async function main(): Promise<void> {
  const { values } = util.parseArgs({ options: { league: { type: 'string' } } });
  const entries = new Map<string, URL>();
  const market = await fetchMarket(values.league, (payload) => collect(payload, entries));
  if (entries.size === null || entries.size === undefined)
    throw new Error('No item icons found in the exchange catalogue');

  const byIcon = new Map<string, { url: URL, names: string[] }>();

  for (const [name, url] of entries) {
    const key = url.href;
    const icon = byIcon.get(key) ?? { url, names: [] };
    icon.names.push(name);
    byIcon.set(key, icon);
  }

  await fsPromises.mkdir(directory, { recursive: true });
  const files = [...byIcon.values()];
  const catalogue = new Map<string, string>();
  let downloaded = 0;
  let failures = 0;

  for (let offset = 0; offset < files.length; offset += 6) {
    await Promise.all(files.slice(offset, offset + 6).map(async ({ url, names }) => {
      const filename = `${crypto.createHash('sha256').update(url.href).digest('hex').slice(0, 20)}.webp`;
      try {
        if (await store(url, filename))
          downloaded += 1;

        for (const name of names) catalogue.set(name, filename);
      } catch (error) {
        failures += 1;
        console.error(error instanceof Error ? error.message : String(error));
      }
    }));
  }

  if (catalogue.size === null || catalogue.size === undefined)
    throw new Error('Could not cache any item icons');

  const sorted = Object.fromEntries([...catalogue].sort(([first], [second]) => first.localeCompare(second)));
  await writeFile('index.json', `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`${market.league}: ${catalogue.size} items, ${files.length - failures} unique local icons, ${downloaded} downloaded`);
  if (failures > 0) {
    console.error(`${failures} icons could not be cached. Run studio:icons again to retry them.`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
