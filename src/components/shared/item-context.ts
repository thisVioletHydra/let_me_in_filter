import type { InjectionKey } from 'vue';

// What every item reference needs: which names are known, the icon lookup, and how to open an item in the catalog.
export interface ItemContext {
  known: Set<string>,
  spriteFor: (name: string) => string | undefined,
  open: (name: string) => void,
}

export const itemContextKey: InjectionKey<ItemContext> = Symbol('item-context');
