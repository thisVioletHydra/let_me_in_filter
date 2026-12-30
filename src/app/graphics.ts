import { siteBase } from '../i18n/locale.ts';
import { queryClient } from './queries.ts';

type Job = { folder: string, url: string, files?: [string, number][] };

const base = import.meta.env.BASE_URL;
const folders: Record<string, string[]> = {
  'extra-sockets': ['extra-sockets'],
  anoints: ['anoint-icons'],
  'skill-gems': ['gem-icons'],
  crafting: ['base-art', 'item-icons'],
  craft: ['base-art', 'magic-bases'],
  uniques: ['unique-icons'],
  chance: ['unique-icons', 'item-icons'],
  farm: ['farm-guides', 'item-icons'],
  'diamond-jewels': ['jewels', 'item-icons'],
  'level-100': ['level-guide', 'item-icons'],
  home: [],
};

async function manifest(): Promise<Job[]> {
  const response = await fetch(base + 'graphics.json', { cache: 'no-cache', priority: 'low' });
  if (!response.ok)
    throw new Error('Не удалось загрузить список графики');

  return response.json();
}

async function storeJob(cache: Cache, job: Job): Promise<void> {
  const url = base + job.url;
  if (job.files === undefined) {
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = url;
    await image.decode();

    return;
  }

  if (await cache.match(url))
    return;

  const response = await fetch(url, { priority: 'low', signal: AbortSignal.timeout(30_000) });
  if (!response.ok)
    return;

  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== job.files.reduce((sum, [, length]) => sum + length, 0))
    return;

  let start = 0;
  const headers = { 'Content-Type': 'image/webp', 'Date': new Date().toUTCString() };

  for (const [file, length] of job.files) {
    await cache.put(base + file, new Response(bytes.slice(start, start + length), { headers }));
    start += length;
  }

  // Only mark a pack complete after the last original URL has been written.
  await cache.put(url, new Response(null));
}

export async function warmGraphics(signal: AbortSignal): Promise<void> {
  const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection;
  if (connection?.saveData || !navigator.onLine || !('caches' in window))
    return;

  if (navigator.serviceWorker === undefined)
    return;

  await navigator.serviceWorker.ready;
  const cache = await caches.open('loot-unique-icons-v1');
  const jobs = await queryClient.fetchQuery({ queryKey: ['graphics.json'], queryFn: manifest, staleTime: Infinity });
  const current = new Set(jobs.map(job => new URL(base + job.url, location.origin).href));
  const prefix = new URL(base + 'graphics/', location.origin).href;

  for (const request of await cache.keys()) {
    if (request.url.startsWith(prefix) && !current.has(request.url))
      await cache.delete(request);
  }

  const pending = [...jobs];
  while (pending.length && !signal.aborted) {
    if (document.hidden)
      await new Promise(resolve => document.addEventListener('visibilitychange', resolve, { once: true }));

    if (signal.aborted)
      return;

    const section = location.pathname.slice(siteBase.length).split('/')[0];
    const priority = folders[section] ?? ['item-icons'];
    const index = pending.findIndex(job => priority.includes(job.folder));
    const [job] = pending.splice(Math.max(0, index), 1);
    try {
      await storeJob(cache, job);
    } catch (error) {
      if (!navigator.onLine || (error instanceof DOMException && error.name === 'QuotaExceededError'))
        throw error;

      console.warn('Не удалось сохранить графику', job.url, error);
    }
  }
}
