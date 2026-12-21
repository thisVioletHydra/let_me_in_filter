import type { Ref } from 'vue';
import type { Market } from '#market/snapshot';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { readMarket } from '#market/snapshot';

// Cloudflare Cron runs at :13 and :43 UTC (wrangler.jsonc).
const marketUrl = 'https://loot-studio-market.mrg0blin-tm.workers.dev/market.json';
const minute = 60_000;
const period = 30 * minute;
const offset = 13 * minute;

export function useMarketRefresh(market: Ref<Market | undefined>, pages: boolean, onUpdate?: () => void) {
  const now = ref(Date.now());
  const elapsed = computed(() => (now.value - offset) % period);
  const progress = computed(() => elapsed.value / period);
  const remaining = computed(() => Math.ceil((period - elapsed.value) / minute));
  const nextRun = computed(() => new Date(now.value - elapsed.value + period)
    .toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
  const pending = computed(() => Date.parse(market.value?.fetchedAt ?? '') < now.value - elapsed.value);
  let timer: number | undefined;
  const jitter = Math.floor(Math.random() * minute);
  let retryAt = 0;
  let fetching = false;

  async function refresh(): Promise<void> {
    now.value = Date.now();
    if (document.hidden || !pending.value)
      return;

    if (fetching || now.value < retryAt || elapsed.value < jitter)
      return;

    fetching = true;
    retryAt = now.value + 5 * minute;
    try {
      const response = await fetch(marketUrl, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok)
        return;

      const snapshot = readMarket(await response.json());
      if (!market.value || Date.parse(snapshot.fetchedAt) <= Date.parse(market.value.fetchedAt))
        return;

      market.value = snapshot;
      onUpdate?.();
    } catch {
      // Keep the last usable snapshot, including the Pages fallback loaded at startup.
      retryAt = Date.now() + 5 * minute;
    } finally {
      fetching = false;
    }
  }

  function tick(): void {
    void refresh();
  }

  onMounted(() => {
    if (pages) {
      timer = window.setInterval(tick, 5000);
      document.addEventListener('visibilitychange', tick);
    }
  });
  onBeforeUnmount(() => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', tick);
  });

  return { nextRun, pending, progress, remaining };
}
