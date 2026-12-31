import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import { pinia } from '#shared/pinia.ts';

import data from './data/tablet-mods.json';

export type TabletSuffix = keyof typeof data.own;

export type TabletPreferences = {
  whole: boolean
  selected: TabletSuffix
  count: number
  descending: boolean
  offersOpen: boolean
  modsOpen: boolean
  othersOpen: boolean
  sourcesOpen: boolean
};

// Keep the key independent of the site locale and other filter/user settings.
export const tabletPreferencesKey = 'loot.tablets.preferences.v1';
export const defaultTabletPreferences: TabletPreferences = {
  whole: false,
  selected: 'Abyss Tablet',
  count: 0,
  descending: true,
  offersOpen: false,
  modsOpen: false,
  othersOpen: false,
  sourcesOpen: false,
};

export function readTabletPreferences(raw: string | null): TabletPreferences {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');

    if (!value || typeof value !== 'object' || Array.isArray(value))
      return { ...defaultTabletPreferences };

    const saved = value as Record<string, unknown>;
    const bool = (name: keyof TabletPreferences): boolean => typeof saved[name] === 'boolean' ? saved[name] : Boolean(defaultTabletPreferences[name]);

    return {
      whole: bool('whole'),
      selected: typeof saved.selected === 'string' && Object.hasOwn(data.own, saved.selected) ? saved.selected as TabletSuffix : defaultTabletPreferences.selected,
      count: saved.count === 1 || saved.count === 2 ? saved.count : 0,
      descending: bool('descending'),
      offersOpen: bool('offersOpen'),
      modsOpen: bool('modsOpen'),
      othersOpen: bool('othersOpen'),
      sourcesOpen: bool('sourcesOpen'),
    };
  } catch {
    return { ...defaultTabletPreferences };
  }
}

function load(): TabletPreferences {
  try {
    return readTabletPreferences(localStorage.getItem(tabletPreferencesKey));
  } catch {
    return { ...defaultTabletPreferences };
  }
}

const defineTabletPreferences = defineStore('tablet-preferences', () => {
  const initial = load();
  const whole = ref(initial.whole);
  const selected = ref(initial.selected);
  const count = ref(initial.count);
  const descending = ref(initial.descending);
  const offersOpen = ref(initial.offersOpen);
  const modsOpen = ref(initial.modsOpen);
  const othersOpen = ref(initial.othersOpen);
  const sourcesOpen = ref(initial.sourcesOpen);
  const state = { whole, selected, count, descending, offersOpen, modsOpen, othersOpen, sourcesOpen };

  // Synchronous writes survive immediate navigation/reload. Blocked storage leaves the in-memory state usable.
  watch(() => Object.fromEntries(Object.entries(state).map(([key, value]) => [key, value.value])), (next) => {
    try {
      localStorage.setItem(tabletPreferencesKey, JSON.stringify(next));
    } catch {
    }
  }, { flush: 'sync' });

  return state;
});

export const useTabletPreferences = () => defineTabletPreferences(pinia);
