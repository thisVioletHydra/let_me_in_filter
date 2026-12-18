import type { useStudioDocument } from './use-studio-document.ts';

import { computed } from 'vue';

import chaosIcon from '../assets/money/Chaos.webp';
import divineIcon from '../assets/money/Divine.webp';
import exaltedIcon from '../assets/money/Exalted.webp';
import mirrorIcon from '../assets/money/Mirror.webp';

// Never print three digits after the comma: in Russian «6,524» reads as six thousand.
const priceFormats = [
  { from: 100, format: new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }) },
  { from: 10, format: new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }) },
  { from: 1, format: new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }) },
  { from: 0, format: new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 2 }) },
];
export const moneyIcons = { Chaos: chaosIcon, Divine: divineIcon, Exalted: exaltedIcon, Mirror: mirrorIcon };

function priceFormatFor(amount: number): Intl.NumberFormat {
  return (priceFormats.find(({ from }) => Math.abs(amount) >= from) ?? priceFormats[3]).format;
}

export function formatPrice(amount: number | undefined): string {
  return amount === undefined ? '—' : priceFormatFor(amount).format(amount);
}

// Splits a price at the decimal comma so the fraction can be set smaller than the whole part.
export function priceParts(amount: number | undefined): { whole: string, fraction: string } {
  if (amount === undefined)
    return { whole: '—', fraction: '' };

  const parts = priceFormatFor(amount).formatToParts(amount);
  const comma = parts.findIndex(({ type }) => type === 'decimal');
  const text = (pieces: Intl.NumberFormatPart[]) => pieces.map(({ value }) => value).join('');

  return comma === -1 ? { whole: text(parts), fraction: '' } : { whole: text(parts.slice(0, comma)), fraction: text(parts.slice(comma)) };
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
