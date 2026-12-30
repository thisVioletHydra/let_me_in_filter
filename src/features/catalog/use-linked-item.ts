import type { ComputedRef, Ref } from 'vue';

import { computed, watch } from 'vue';
import { readItem } from '../../app/router.ts';
import { slug } from '../../shared/catalog/slug.ts';

// A link to an item (/item/<name>) opens its card, on start and while the site is already open.
export function useLinkedItem(items: ComputedRef<{ name: string }[]>, group: Ref<string>, open: (name: string) => void): void {
  const linked = computed(() => {
    const key = readItem();

    return key && group.value !== 'Уникальные' ? items.value.find((item) => slug(item.name) === slug(key))?.name : undefined;
  });
  // After the view watchers, which clear the choice when the section changes.
  watch(linked, (name) => {
    if (name)
      open(name);
  }, { immediate: true, flush: 'post' });
}
