import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';

const storageKey = 'loot.kulemak.v1';

export type SavedRing = { ids: unknown[], rolls: [number, string[]][], partial: boolean };

// Прежний вид записи это просто список id.
function read(): SavedRing {
  const empty: SavedRing = { ids: [], rolls: [], partial: false };
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(value))
      return { ...empty, ids: value };

    const rolls = Array.isArray(value.rolls) && value.rolls.every((pair: unknown) => Array.isArray(pair)
      && Array.isArray(pair[1]) && pair[1].every((line: unknown) => typeof line === 'string'));

    return { ids: Array.isArray(value.ids) ? value.ids : [], rolls: rolls ? value.rolls : [], partial: value.partial === true };
  } catch {
    return empty;
  }
}

const defineRing = defineStore('kulemak-ring', () => {
  const saved = ref(read());

  function save(ring: SavedRing): void {
    saved.value = ring;
    try {
      localStorage.setItem(storageKey, JSON.stringify(ring));
    } catch {
      // Без хранилища кольцо живёт до закрытия вкладки.
    }
  }

  return { saved, save };
});

export const useRingStore = () => defineRing(pinia);
