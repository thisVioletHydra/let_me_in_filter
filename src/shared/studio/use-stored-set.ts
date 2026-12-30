import { defineStore, storeToRefs } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../pinia.ts';

// Набор отмеченных id, который переживает перезагрузку страницы.
function setup(key: string, initial: string[]) {
  function read(): string[] {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');

      return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : initial;
    } catch {
      return initial;
    }
  }

  const picked = ref(new Set(read()));

  function save(next: Set<string>): void {
    picked.value = next;

    try {
      localStorage.setItem(key, JSON.stringify([...next]));
    } catch {
      // Без хранилища отметки живут до закрытия вкладки.
    }
  }

  function toggle(id: string): void {
    const next = new Set(picked.value);
    if (next.delete(id) === false)
      next.add(id);

    save(next);
  }

  return { picked, toggle, clear: () => save(new Set()) };
}

// По стору на ключ localStorage.
export function useStoredSet(key: string, initial: string[]) {
  const store = defineStore(key, () => setup(key, initial))(pinia);

  return { ...storeToRefs(store), toggle: store.toggle, clear: store.clear };
}
