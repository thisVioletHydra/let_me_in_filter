// The emulator's answer to an action, in one place so new items and presets get it for free. It stays calm:
// no flashes, only the changed lines of the item take a colour and ease back to their own.
import { onBeforeUnmount, shallowRef } from 'vue';

import { modText } from '../../studio/crafting-sim/item.ts';
import type { Item, Mod } from '../../studio/crafting-sim/item.ts';

// Long enough to find the line; the next action restarts it, so quick clicks never blink.
const held = 1200;

export function lineKey(item: Item, mod: Mod): string {
  return mod.hidden === true ? 'hidden' : modText(item, mod);
}

export function useCraftFeedback() {
  const marked = shallowRef(new Set<string>());
  let timer: number | undefined;
  function clear(): void {
    window.clearTimeout(timer);
    marked.value = new Set();
  }
  onBeforeUnmount(clear);

  return {
    marked,
    clear,
    // Compares the item before and after, so only what really changed is marked.
    changed: (before: Item, after: Item): void => {
      const known = new Set(before.mods.map(mod => lineKey(before, mod)));
      window.clearTimeout(timer);
      marked.value = new Set(after.mods.map(mod => lineKey(after, mod)).filter(line => !known.has(line)));
      timer = window.setTimeout(clear, held);
    },
  };
}
