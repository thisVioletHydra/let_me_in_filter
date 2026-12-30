import { defineStore } from 'pinia';
import { shallowRef } from 'vue';
import { pinia } from '../pinia.ts';

const storageKey = 'loot.studio-state';

type UniqueView = {
  showSlots?: boolean,
  basis?: string,
  marketFilter?: string,
  sortMode?: string,
  query?: string,
  category?: string,
};

type StudioState = {
  uniqueView?: UniqueView,
  browsing?: boolean,
  tab?: 'items' | 'code',
  inspector?: 'look' | 'effects' | 'conditions',
  query?: string,
  group?: string,
  rule?: number,
  catalogGroup?: string,
  catalogCategory?: string,
};

function stored(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');

    return typeof value === 'object' && value !== null && Array.isArray(value) === false ? value as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function readUniqueView(value: unknown): UniqueView | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return undefined;

  const view = value as Record<string, unknown>;

  return {
    showSlots: typeof view.showSlots === 'boolean' ? view.showSlots : undefined,
    basis: text(view.basis),
    marketFilter: text(view.marketFilter),
    sortMode: text(view.sortMode),
    query: text(view.query),
    category: text(view.category),
  };
}

function load(): StudioState {
  const state = stored();

  return {
    browsing: typeof state.browsing === 'boolean' ? state.browsing : undefined,
    tab: state.tab === 'items' || state.tab === 'code' ? state.tab : undefined,
    inspector: state.inspector === 'look' || state.inspector === 'effects' || state.inspector === 'conditions' ? state.inspector : undefined,
    query: text(state.query),
    group: text(state.group),
    rule: typeof state.rule === 'number' && Number.isInteger(state.rule) ? state.rule : undefined,
    catalogGroup: text(state.catalogGroup),
    catalogCategory: text(state.catalogCategory),
    uniqueView: readUniqueView(state.uniqueView),
  };
}

const defineStudioState = defineStore('studio-state', () => {
  const state = shallowRef(load());

  // Writes only the given fields, so each component keeps the others it saved.
  function patch(changes: StudioState): void {
    state.value = { ...state.value, ...changes };
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...stored(), ...changes }));
    } catch {
      console.warn('Состояние редактора не сохраняется в этом браузере');
    }
  }

  return { state, patch };
});

export function readStudioState(): StudioState {
  return defineStudioState(pinia).state;
}

export function writeStudioState(changes: StudioState): void {
  defineStudioState(pinia).patch(changes);
}
