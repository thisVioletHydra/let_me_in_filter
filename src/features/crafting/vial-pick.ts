// A vial or a forgemark asks which modifier to give up: the line of the card answers.
import type { Ref, ShallowRef } from 'vue';
import type { CraftData, Item, Mod } from './sim/index.ts';

import { forgeItems, forgeTarget, marksFor, vialClasses, vialRefusal } from './sim/index.ts';

export function useVialPick(held: Ref<string>, item: ShallowRef<Item>, use: (name: string, keep: boolean, target: number) => void) {
  return (event: MouseEvent, mod: Mod): void => {
    if (vialClasses[held.value] === undefined && forgeItems[held.value] === undefined)
      return;

    event.stopPropagation();
    use(held.value, event.shiftKey, item.value.mods.indexOf(mod));
  };
}

// Which lines of the card answer to what is in hand.
export function takesLine(data: CraftData, held: string, item: Item, mod: Mod): boolean {
  if (mod.forge !== undefined)
    return false;

  if (forgeItems[held])
    return forgeTarget(data, item, held, mod);

  return vialClasses[held] !== undefined && mod.affix === 's' && vialRefusal(item, held) === undefined;
}

// What the vial in hand can give this item: listed beside the vials, so nothing covers the card.
export function marksOf(data: CraftData, item: Item, held: string): { en: string, ru: string }[] {
  if (vialClasses[held] === undefined || vialRefusal(item, held) !== undefined)
    return [];

  const line = (text: string) => text.replaceAll('\n', ', ');

  return marksFor(data, item.base, held).filter(mark => mark.level <= item.level).map(mark => ({ en: line(mark.text), ru: line(mark.ru ?? '') }));
}
