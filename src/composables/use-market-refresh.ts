import type { Ref } from 'vue';
import type { Market } from '#market/snapshot';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { readMarket } from '#market/snapshot';

// GitHub Pages runs at :13 and :43 UTC (.github/workflows/static.yml).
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
  let retryAt = 0;
  let fetching = false;

  async function refresh(): Promise<void> {
    now.value = Date.now();
    if (document.hidden || !pending.value)
      return;

    if (fetching || now.value < retryAt)
      return;

    fetching = true;
    retryAt = now.value + minute;
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}market.json`, {
        cache: 'no-cache',
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok)
        return;

      const snapshot = readMarket(await response.json());
      if (market.value && Date.parse(snapshot.fetchedAt) > Date.parse(market.value.fetchedAt)) {
        market.value = snapshot;
        onUpdate?.();
      }
    } catch {
      retryAt = Date.now() + minute;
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
