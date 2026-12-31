// The list of presets in the header: its search and its closing.
import type { CraftData, Preset } from './sim/index.ts';

import { computed, ref, useTemplateRef } from 'vue';
import { craftPresets as presets, groupPresets } from './sim/index.ts';

export function usePresetMenu(data: CraftData, pick: (entry: Preset) => void) {
  const picker = useTemplateRef<HTMLDetailsElement>('picker');
  const presetQuery = ref('');
  const presetGroups = computed(() => groupPresets({ presets, bases: data.bases, query: presetQuery.value }));

  function closePicker(): void {
    if (picker.value)
      picker.value.open = false;
  }

  // The list closes on a press anywhere else.
  function leavePicker(event: PointerEvent): void {
    if (picker.value?.contains(event.target as Node) === false)
      closePicker();
  }

  function pickPreset(entry: Preset): void {
    closePicker();
    presetQuery.value = '';
    pick(entry);
  }

  return { presetQuery, presetGroups, closePicker, leavePicker, pickPreset };
}
