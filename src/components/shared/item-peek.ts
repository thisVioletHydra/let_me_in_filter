import { shallowRef } from 'vue';

// The one mini card of the site: the chip under the pointer or keyboard focus, if any.
export const peek = shallowRef<{ name: string, anchor: HTMLElement }>();
export const peekId = 'item-peek';

export function showPeek(name: string, anchor: EventTarget | null): void {
  if (anchor instanceof HTMLElement)
    peek.value = { name, anchor };
}

export function hidePeek(): void {
  peek.value = undefined;
}
