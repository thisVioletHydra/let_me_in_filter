// A vial or a forgemark asks which modifier to give up: the line of the card answers.
import type { Ref, ShallowRef } from 'vue';

import { vialClasses } from './sim/blood.ts';
import { forgeItems } from './sim/forge.ts';
import type { Item, Mod } from './sim/item.ts';

export function useVialPick(held: Ref<string>, item: ShallowRef<Item>, use: (name: string, keep: boolean, target: number) => void) {
  return (event: MouseEvent, mod: Mod): void => {
    if (vialClasses[held.value] === undefined && forgeItems[held.value] === undefined)
      return;
    event.stopPropagation();
    use(held.value, event.shiftKey, item.value.mods.indexOf(mod));
  };
}

// Which lines of the card answer to what is in hand.
export const takesLine = (held: string, mod: Mod) => forgeItems[held] !== undefined || (vialClasses[held] !== undefined && mod.affix === 's');
