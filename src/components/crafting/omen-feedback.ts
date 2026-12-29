// Which omens an action takes: shown before the throw, and remembered for a moment after it.
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue';
import type { Ref, ShallowRef } from 'vue';

import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { apply } from '../../studio/crafting-sim/engine.ts';
import type { Item } from '../../studio/crafting-sim/item.ts';
import { lineKey } from './craft-feedback.ts';

export type Outcome = { name: string, omens: string[], added: string[] };

export function useOmenFeedback(data: CraftData, item: ShallowRef<Item>, on: Ref<string[]>, next: () => string) {
  const hovered = ref('');
  // A dry run of the real rules, so the preview cannot disagree with the throw. Fixed dice keep it still.
  const fires = computed(() => {
    const name = hovered.value || next();
    if (name === '' || on.value.length === 0 || name === 'reveal')
      return undefined;
    const result = apply(data, item.value, name, on.value, () => 0.5);

    return result.ok ? result.used : undefined;
  });
  const fired = ref<string[]>([]);
  const outcome = shallowRef<Outcome>();
  let timer: number | undefined;
  function forget(): void {
    window.clearTimeout(timer);
    fired.value = [];
    outcome.value = undefined;
  }
  onBeforeUnmount(forget);

  return {
    hovered,
    fires,
    fired,
    outcome,
    forget,
    // Switches off the omens a throw used up and keeps what to show about it; call before the item changes.
    thrown: (name: string, used: string[], after: Item): void => {
      forget();
      const burnt = used.filter(omen => on.value.includes(omen));
      if (burnt.length === 0)
        return;
      on.value = on.value.filter(omen => !burnt.includes(omen));
      const known = new Set(item.value.mods.map(mod => lineKey(item.value, mod)));
      const added = after.mods.map(mod => lineKey(after, mod)).filter(line => !known.has(line)).map(line => line === 'hidden' ? 'скрытое свойство' : line);
      fired.value = burnt;
      outcome.value = { name, omens: burnt, added };
      timer = window.setTimeout(() => (fired.value = []), 1200);
    },
  };
}
