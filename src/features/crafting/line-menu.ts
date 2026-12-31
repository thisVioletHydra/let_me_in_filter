// Deleting a line of the card by hand: not a craft, free, noted in the history, taken back by «Шаг назад».
import type { Ref, ShallowRef } from 'vue';
import type LineMenu from './LineMenu.vue';
import type { Item, Mod } from './sim/index.ts';

import { useTemplateRef } from 'vue';
import { modText } from './sim/index.ts';

type Card = {
  held: Ref<string>,
  item: ShallowRef<Item>,
  log: ShallowRef<{ name: string, total: number, got?: string }[]>,
  message: Ref<string>,
  ok: Ref<boolean>,
  // What goes before any change of the item: the snapshot «Шаг назад» returns to.
  remember: () => void,
};

export function useLineMenu({ held, item, log, message, ok, remember }: Card) {
  const lines = useTemplateRef<InstanceType<typeof LineMenu>>('lines');
  // With something in hand the right button puts it back, as everywhere on the page.
  const lineMenu = (event: MouseEvent, mod: Mod): void => {
    if (held.value)
      return;

    event.preventDefault();
    void lines.value?.open(mod, event.clientX, event.clientY);
  };
  const removeLine = (mod: Mod): void => {
    remember();
    const got = mod.hidden ? 'скрытое свойство' : modText(item.value, mod).replaceAll('\n', ', ');
    item.value = { ...item.value, mods: item.value.mods.filter(entry => entry !== mod) };
    log.value = [...log.value, { name: 'Удалено вручную', total: log.value.at(-1)?.total ?? 0, got }];
    message.value = 'Строка удалена вручную.';
    ok.value = true;
  };

  return { lines, lineMenu, removeLine };
}
