import { defineStore, storeToRefs } from 'pinia';
import { ref, watch } from 'vue';
import { pinia } from '../../shared/pinia.ts';

function savedNames(key: string): string[] {
  try {
    const names: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');

    return Array.isArray(names) ? names.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

const defineCatalogHistory = defineStore('catalog-history', () => {
  const favorites = ref(savedNames('loot.favorites'));
  const recent = ref(savedNames('loot.recent'));
  watch([favorites, recent], () => {
    try {
      localStorage.setItem('loot.favorites', JSON.stringify(favorites.value));
      localStorage.setItem('loot.recent', JSON.stringify(recent.value));
    } catch {
      console.warn('Списки предметов доступны только в этой вкладке');
    }
  });

  return { favorites, recent };
});

export function useCatalogHistory() {
  return storeToRefs(defineCatalogHistory(pinia));
}
