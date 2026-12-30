// The item brought in from the market: the craft starts from it, and comes back to it after «Выбросить».
import { shallowRef } from 'vue';
import type { Ref } from 'vue';

import type { Base } from './sim/data.ts';
import { hasPlainQuality, socketLimit } from './sim/gear.ts';
import type { Item } from './sim/item.ts';

type Bench = { exceptional: Ref<boolean>, fullQuality: Ref<boolean>, cls: Ref<string>, baseIndex: Ref<number>, level: Ref<number>, bases: Readonly<Ref<Base[]>>, restart: () => void };

export function usePastedItem(saved: Item | undefined, bench: Bench) {
  const imported = shallowRef(saved);
  function load(next: Item): void {
    // The marks of the base follow the item, so dressing it changes nothing.
    bench.exceptional.value = next.sockets.length > socketLimit(next.base.cls);
    bench.fullQuality.value = hasPlainQuality(next.base.cls) && next.quality >= 20;
    imported.value = next;
    bench.cls.value = next.base.cls;
    bench.baseIndex.value = bench.bases.value.findIndex(entry => entry.name === next.base.name);
    bench.level.value = next.level;
    bench.restart();
  }
  function setLevel(next: number): void {
    imported.value = undefined;
    bench.level.value = next;
  }

  return { imported, load, setLevel };
}
