const storageKey = 'loot.studio-state';

export type StudioState = {
  browsing?: boolean,
  tab?: 'items' | 'code',
  inspector?: 'look' | 'effects' | 'conditions',
  query?: string,
  group?: string,
  rule?: number,
};

export function readStudioState(): StudioState {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    if (typeof value !== 'object' || value === null || Array.isArray(value))
      return {};

    const state = value as Record<string, unknown>;

    return {
      browsing: typeof state.browsing === 'boolean' ? state.browsing : undefined,
      tab: state.tab === 'items' || state.tab === 'code' ? state.tab : undefined,
      inspector: state.inspector === 'look' || state.inspector === 'effects' || state.inspector === 'conditions' ? state.inspector : undefined,
      query: typeof state.query === 'string' ? state.query : undefined,
      group: typeof state.group === 'string' ? state.group : undefined,
      rule: typeof state.rule === 'number' && Number.isInteger(state.rule) ? state.rule : undefined,
    };
  } catch {
    return {};
  }
}

export function writeStudioState(state: StudioState): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    console.warn('Состояние редактора не сохраняется в этом браузере');
  }
}
