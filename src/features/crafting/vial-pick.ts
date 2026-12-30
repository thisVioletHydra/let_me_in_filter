// A vial or a forgemark asks which modifier to give up: the line of the card answers.
import type { Ref, ShallowRef } from 'vue';

import { forgeItems, forgeRefusal, vialClasses, vialRefusal } from './sim/index.ts';
import type { Item, Mod } from './sim/index.ts';

export function useVialPick(held: Ref<string>, item: ShallowRef<Item>, use: (name: string, keep: boolean, target: number) => void) {
  return (event: MouseEvent, mod: Mod): void => {
    if (vialClasses[held.value] === undefined && forgeItems[held.value] === undefined)
      return;
    event.stopPropagation();
    use(held.value, event.shiftKey, item.value.mods.indexOf(mod));
  };
}

// Which lines of the card answer to what is in hand.
export function takesLine(held: string, item: Item, mod: Mod): boolean {
  if (mod.forge !== undefined)
    return false;
  if (forgeItems[held])
    return forgeRefusal(item, held) === undefined;

  return vialClasses[held] !== undefined && mod.affix === 's' && vialRefusal(item, held) === undefined;
}
