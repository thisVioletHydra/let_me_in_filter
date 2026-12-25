import type { Exchange } from '#market/exchange';

import { shallowRef } from 'vue';
import { readExchange } from '#market/exchange';

const exchange = shallowRef<Exchange>();
let loadedAt = 0;

// Loaded when something first shows it, then again after the next Pages build.
export function useExchange() {
  if (Date.now() - loadedAt > 30 * 60_000) {
    loadedAt = Date.now();
    fetch(`${import.meta.env.BASE_URL}exchange.json`, { cache: 'no-cache' })
      .then((response) => response.json())
      .then((value: unknown) => {
        exchange.value = readExchange(value) ?? exchange.value;
      })
      // Without it the page simply has no exchange line.
      .catch(() => undefined);
  }

  return exchange;
}
