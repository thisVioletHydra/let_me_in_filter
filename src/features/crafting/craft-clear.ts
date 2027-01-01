import type { Ref } from 'vue';
import type { Item, Preset } from './sim/index.ts';
import type { CraftSession, Snapshot } from './craft-session.ts';

import { newItem } from './sim/index.ts';

type Clearable = {
  empty: Ref<boolean>,
  item: Ref<Item>,
  level: Ref<number>,
  imported: Ref<Item | undefined>,
  preset: Ref<Preset | undefined>,
  at: Ref<number>,
  past: Ref<Snapshot[]>,
  spent: Ref<Record<string, number>>,
  log: Ref<{ name: string, total: number, got?: string }[]>,
  omens: Ref<string[]>,
  attempts: Ref<number>,
  burned: Ref<number>,
  basePrice: Ref<number | undefined>,
  message: Ref<string>,
  ok: Ref<boolean>,
  clear: () => void,
};

export function clearCraftCard(state: Clearable): void {
  if (state.empty.value)
    return;

  state.empty.value = true;
  state.clear();
  state.imported.value = undefined;
  state.preset.value = undefined;
  state.at.value = 0;
  state.past.value = [];
  state.spent.value = {};
  state.log.value = [];
  state.omens.value = [];
  state.attempts.value = 1;
  state.burned.value = 0;
  state.basePrice.value = undefined;
  state.message.value = '';
  state.ok.value = true;
  // Keep a harmless internal base for existing computed helpers, never actionable in empty mode.
  state.item.value = newItem(state.item.value.base, state.level.value);
}

type Shell = { cls: Ref<string>, baseIndex: Ref<number>, exceptional: Ref<boolean>, fullQuality: Ref<boolean>, held: Ref<string>, tab: Ref<string>, socket: Ref<string>, query: Ref<string> };

export function captureCraft(state: Clearable, shell: Shell): CraftSession {
  return {
    empty: state.empty.value,
    item: state.item.value,
    level: state.level.value,
    imported: state.imported.value,
    preset: state.preset.value?.id,
    at: state.at.value,
    past: state.past.value,
    spent: state.spent.value,
    log: state.log.value,
    omens: state.omens.value,
    attempts: state.attempts.value,
    burned: state.burned.value,
    basePrice: state.basePrice.value,
    message: state.message.value,
    ok: state.ok.value,
    cls: shell.cls.value,
    baseIndex: shell.baseIndex.value,
    exceptional: shell.exceptional.value,
    fullQuality: shell.fullQuality.value,
    held: shell.held.value,
    tab: shell.tab.value,
    socket: shell.socket.value,
    query: shell.query.value,
  };
}
