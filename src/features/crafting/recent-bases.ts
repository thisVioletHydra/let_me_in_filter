import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';

const storageKey = 'craft-recent-bases';

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '[]') as string[];
  } catch {
    return [];
  }
}

const defineRecentBases = defineStore('recent-bases', () => {
  const names = ref(read());

  function add(name: string): void {
    names.value = [name, ...names.value.filter(other => other !== name)].slice(0, 6);
    try {
      localStorage.setItem(storageKey, JSON.stringify(names.value));
    } catch {
      // A full or closed storage only loses the list of recent bases.
    }
  }

  return { names, add };
});

export const useRecentBasesStore = () => defineRecentBases(pinia);
