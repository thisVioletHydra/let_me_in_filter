import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '#shared/pinia.ts';
import { collectible, readCollection } from './secrets.ts';

const key = 'loot.secrets.collected.v1';

function load(): string[] {
  try {
    return readCollection(localStorage.getItem(key));
  } catch {
    return [];
  }
}

const defineSecretCollection = defineStore('secret-collection', () => {
  const collected = ref(load());

  function toggle(id: string): void {
    if (!collectible.some(entry => entry.id === id))
      return;

    collected.value = collected.value.includes(id)
      ? collected.value.filter(item => item !== id)
      : [...collected.value, id];

    try {
      localStorage.setItem(key, JSON.stringify(collected.value));
    } catch {
    }
  }

  return { collected, toggle };
});

export const useSecretCollection = () => defineSecretCollection(pinia);
