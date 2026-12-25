import { shallowRef } from 'vue';

// The one mini card of the site. Any element with data-peek="English name" opens it, so a list only has to
// mark its items: data-peek-unique asks for the unique of that name. ItemPeek does the listening.
export const peek = shallowRef<{ name: string, unique: boolean, anchor: HTMLElement }>();
export const peekId = 'item-peek';

export function hidePeek(): void {
  peek.value = undefined;
}
