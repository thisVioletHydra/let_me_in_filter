import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '#shared/pinia.ts';

export type JewelColor = 'ruby' | 'emerald' | 'sapphire' | 'diamond';
const key = 'loot.jewel-color';

export function jewelColor(value: unknown): JewelColor | undefined {
  return value === 'ruby' || value === 'emerald' || value === 'sapphire' || value === 'diamond' ? value : undefined;
}

function read(): JewelColor {
  try {
    return jewelColor(localStorage.getItem(key)) ?? 'ruby';
  } catch {
    return 'ruby';
  }
}

const definePreferences = defineStore('jewel-preferences', () => {
  const color = ref(read());

  function select(value: JewelColor): void {
    if (jewelColor(value) === null || jewelColor(value) === undefined)
      return;

    color.value = value;
    try {
      localStorage.setItem(key, value);
    } catch {
    }
  }

  return { color, select };
});
export const useJewelPreferences = () => definePreferences(pinia);
