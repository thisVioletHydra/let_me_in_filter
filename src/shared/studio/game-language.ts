import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { pinia } from '../pinia.ts';

export type GameLanguage = 'EN' | 'RU';
const key = 'loot.game-language';

export function gameLanguage(value: unknown): GameLanguage | undefined {
  return value === 'EN' || value === 'RU' ? value : undefined;
}

function read(): GameLanguage | undefined {
  try {
    return gameLanguage(localStorage.getItem(key));
  } catch {
    return undefined;
  }
}

const defineLanguage = defineStore('game-client-language', () => {
  const selected = ref(read());

  function setLanguage(value: GameLanguage): void {
    if (gameLanguage(value) === undefined)
      return;

    selected.value = value;
    try {
      localStorage.setItem(key, value);
    } catch {
    }
  }

  return { selected, setLanguage };
});

export function useGameLanguage(fallback: GameLanguage) {
  const store = defineLanguage(pinia);
  const language = computed(() => store.selected ?? fallback);

  return { language, setLanguage: store.setLanguage };
}
