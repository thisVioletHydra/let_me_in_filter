import type { ComponentPublicInstance, ComputedRef, WatchSource } from 'vue';

import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

const step = 96;

// A long list draws only what the reader has come close to. The rest is added
// when the marker after the last drawn entry gets near the screen.
export function useShown<T>(list: ComputedRef<T[]>, current: () => T | undefined, restart: WatchSource[]) {
  const limit = ref(step);
  let marker: Element | undefined;
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting))
      return;

    limit.value = shown.value.length + step;
    // Observe again: a marker that stays on screen reports only once.
    void nextTick(() => {
      if (marker) {
        observer.unobserve(marker);
        observer.observe(marker);
      }
    });
  }, { rootMargin: '600px 0px', scrollMargin: '600px 0px' } as IntersectionObserverInit);

  // The chosen entry is always drawn, so arrows and links can scroll to it.
  const shown = computed(() => {
    const chosen = current();
    const index = chosen === undefined ? -1 : list.value.indexOf(chosen);

    return list.value.slice(0, Math.max(limit.value, index + 1));
  });

  watch(restart, () => {
    limit.value = step;
  });

  function more(element: Element | ComponentPublicInstance | null): void {
    const next = element instanceof Element ? element : undefined;
    if (next === marker)
      return;

    if (marker)
      observer.unobserve(marker);

    marker = next;
    if (marker)
      observer.observe(marker);
  }

  onBeforeUnmount(() => observer.disconnect());

  return { shown, more };
}
