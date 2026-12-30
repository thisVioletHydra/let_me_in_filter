import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';
import type { Run } from './level-100.ts';

const storageKey = 'loot.level-100';

function read(): Partial<Run> {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<Run>;
  } catch {
    return {};
  }
}

const defineLevelRun = defineStore('level-run', () => {
  const saved = ref(read());

  function save(run: Run): void {
    saved.value = run;
    try {
      localStorage.setItem(storageKey, JSON.stringify(run));
    } catch {
      // Without storage the numbers live until the tab is closed.
    }
  }

  return { saved, save };
});

export const useLevelRunStore = () => defineLevelRun(pinia);
