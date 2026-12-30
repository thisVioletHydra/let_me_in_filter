import { QueryClient } from '@tanstack/vue-query';
import { readMarket } from '#market/snapshot.ts';

// One cache for what the screens download: the same file is not requested twice.
// The release check (watch-release.ts) and the local editor API stay outside: they must always ask.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Without a network the service worker still answers, so a query must not pause while offline.
      networkMode: 'always',
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      // Kept while the tab lives: a section opened again shows its data at once.
      gcTime: Number.POSITIVE_INFINITY,
    },
  },
});

async function download(name: string): Promise<Response> {
  // Pages caches files for minutes; revalidate so a fresh deploy is picked up.
  const response = await fetch(import.meta.env.BASE_URL + name, { cache: 'no-cache', signal: AbortSignal.timeout(60_000) });
  if (!response.ok)
    throw new Error(`Не удалось загрузить ${name}.`);

  return response;
}

// staleTime is 0 where a caller needs the file as it is published right now; a request already on its way is shared.
export const filterQuery = {
  queryKey: ['let_me_in.filter'],
  queryFn: async () => (await download('let_me_in.filter')).text(),
};

export const marketQuery = {
  queryKey: ['market.json'],
  queryFn: async () => readMarket(await (await download('market.json')).json()),
};

export const jsonQuery = (name: string) => ({
  queryKey: [name],
  queryFn: async (): Promise<unknown> => (await download(name)).json(),
  // Pages publishes twice an hour.
  staleTime: 30 * 60_000,
});
