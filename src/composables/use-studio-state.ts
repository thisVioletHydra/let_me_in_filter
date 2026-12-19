const storageKey = 'loot.studio-state';

export type StudioState = {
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

export function readStudioState(): StudioState {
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
  };
}

// Writes only the given fields, so each component keeps the others it saved.
export function writeStudioState(patch: StudioState): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...stored(), ...patch }));
  } catch {
    console.warn('Состояние редактора не сохраняется в этом браузере');
  }
}
