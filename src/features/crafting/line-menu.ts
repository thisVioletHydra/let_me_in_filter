// Deleting a line of the card by hand: not a craft, free, noted in the history, taken back by «Шаг назад».
import type { Ref, ShallowRef } from 'vue';
import type LineMenu from './LineMenu.vue';
import type ManualAffixPicker from './ManualAffixPicker.vue';
import type { CraftData, Item, ManualSelection, Mod } from './sim/index.ts';

import { computed, useTemplateRef } from 'vue';
import { addManualModifier, manualCandidates, manualRefusal, modText } from './sim/index.ts';

type Card = {
  data: CraftData,
  guided: () => boolean,
  held: Ref<string>,
  item: ShallowRef<Item>,
  log: ShallowRef<{ name: string, total: number, got?: string }[]>,
  message: Ref<string>,
  ok: Ref<boolean>,
  // What goes before any change of the item: the snapshot «Шаг назад» returns to.
  remember: () => void,
};

export function useLineMenu({ data, guided, held, item, log, message, ok, remember }: Card) {
  const lines = useTemplateRef<InstanceType<typeof LineMenu>>('lines');
  const manualPicker = useTemplateRef<InstanceType<typeof ManualAffixPicker>>('manual-picker');
  const manualBlocked = computed(() => guided() ? 'Сначала заверши пресет или выбери свободный крафт.' : manualRefusal(item.value) ?? (manualCandidates(data, item.value).length ? undefined : 'Нет доступных свободных свойств.'));
  const addLine = (selection: ManualSelection): void => {
    if (manualBlocked.value)
      return;

    const result = addManualModifier(data, item.value, selection);
    ok.value = result.ok;
    message.value = result.message;
    if (!result.ok)
      return;

    remember();
    // The history records the edit, but the currency ledger and the recipe position do not move.
    item.value = result.item;
    const got = modText(item.value, item.value.mods.at(-1)!).replaceAll('\n', ', ');
    log.value = [...log.value, { name: 'Добавлено вручную (тест)', total: log.value.at(-1)?.total ?? 0, got }];
  };
  // With something in hand the right button puts it back, as everywhere on the page.
  const lineMenu = (event: MouseEvent, mod?: Mod): void => {
    if (held.value)
      return;

    event.preventDefault();
    event.stopPropagation();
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

  return { lines, lineMenu, removeLine, manualPicker, manualBlocked, addLine };
}
