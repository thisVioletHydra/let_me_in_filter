// The two marks of the base, and the preset steps they make needless.
import { ref, watch } from 'vue';
import type { Ref, ShallowRef } from 'vue';

import { outfit, ready } from '../../studio/crafting-sim/gear.ts';
import type { Item } from '../../studio/crafting-sim/item.ts';

export function useGear(saved: { exceptional?: boolean, fullQuality?: boolean } | undefined) {
  const exceptional = ref(saved?.exceptional ?? false);
  const fullQuality = ref(saved?.fullQuality ?? false);
  const dress = (item: Item) => outfit(item, { exceptional: exceptional.value, quality: fullQuality.value });

  // Steps the item already satisfies, such as an orb for sockets it has, are passed by.
  function skipReady(item: Item, steps: { use: string, until?: string }[], at: Ref<number>): void {
    while (steps[at.value] !== undefined && ready(item, steps[at.value]!))
      at.value++;
  }
  // A mark switched in the middle of a craft changes the item in hand.
  function onMark(item: ShallowRef<Item>, after: () => void): void {
    watch([exceptional, fullQuality], () => {
      item.value = dress(item.value);
      after();
    });
  }

  return { exceptional, fullQuality, dress, skipReady, onMark };
}
