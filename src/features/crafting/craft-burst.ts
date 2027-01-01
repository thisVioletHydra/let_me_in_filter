import type { Item } from './sim/index.ts';
import type { FrameState } from './item-frame.ts';

import { onBeforeUnmount, shallowRef } from 'vue';
import { newFrameState } from './item-frame.ts';

export function useCraftBurst() {
  // Ephemeral visual state is not part of the saved item, history or undo snapshots.
  const burst = shallowRef<{ id: number, state: FrameState }>();
  let burstId = 0;
  let burstTimer: ReturnType<typeof setTimeout> | undefined;
  function clearBurst(): void {
    clearTimeout(burstTimer);
    burst.value = undefined;
  }

  function playBurst(before: Item, after: Item): void {
    const state = newFrameState(before, after);
    if (state === undefined)
      return;

    clearBurst();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;

    burst.value = { id: ++burstId, state };
    burstTimer = setTimeout(clearBurst, state === 'sanctified' ? 1040 : 1300);
  }

  onBeforeUnmount(clearBurst);

  return { burst, clearBurst, playBurst };
}
