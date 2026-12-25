import type { ExchangeRates } from '#market/economy';
import type { InjectionKey } from 'vue';

// What every item reference needs: which names are known, the icon and price lookup, and how to open an item in the catalog.
export interface ItemContext {
  known: Set<string>,
  spriteFor: (name: string) => string | undefined,
  open: (name: string) => void,
  priceOf: (name: string) => number | undefined,
  isUnique: (name: string) => boolean,
  rates: ExchangeRates | undefined,
}

export const itemContextKey: InjectionKey<ItemContext> = Symbol('item-context');
