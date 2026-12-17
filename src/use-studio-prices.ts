import type { useStudioDocument } from './use-studio-document.ts';

import { computed } from 'vue';

import chaosIcon from './assets/money/Chaos.webp';
import divineIcon from './assets/money/Divine.webp';
import exaltedIcon from './assets/money/Exalted.webp';
import mirrorIcon from './assets/money/Mirror.webp';

const priceFormat = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 4 });
export const moneyIcons = { Chaos: chaosIcon, Divine: divineIcon, Exalted: exaltedIcon, Mirror: mirrorIcon };

export function formatPrice(amount: number | undefined): string {
  return amount === undefined ? '—' : priceFormat.format(amount);
}

export function useStudioPrices(files: ReturnType<typeof useStudioDocument>) {
  const { economy, economyUnit, market } = files;

  const chaosPerDivine = computed(() => economy.value?.rates.Chaos === undefined ? undefined : 1 / economy.value.rates.Chaos);
  const exaltedPerDivine = computed(() => economy.value?.rates.Exalted === undefined ? undefined : 1 / economy.value.rates.Exalted);
  const marketRates = computed(() => [
    { from: 'Mirror', to: 'Divine', amount: economy.value?.mirror, prefix: '' },
    { from: 'Divine', to: 'Divine', amount: 1, prefix: '' },
    { from: 'Divine', to: 'Chaos', amount: chaosPerDivine.value, prefix: 'За ' },
    { from: 'Divine', to: 'Exalted', amount: exaltedPerDivine.value, prefix: 'За ' },
  ] as const);
  const marketTime = computed(() => market.value
    ? new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'Asia/Bishkek',
    }).format(new Date(market.value.fetchedAt))
    : '');
  const economyRate = computed(() => economy.value?.rates[economyUnit.value]);

  function convertPrice(divines: number | undefined): number | undefined {
    const rate = economyRate.value;

    return divines === undefined || rate === undefined ? undefined : divines / rate;
  }

  return { marketRates, marketTime, convertPrice };
}
