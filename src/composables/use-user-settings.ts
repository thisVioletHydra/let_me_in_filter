import type { Ref } from 'vue';
import type { FilterDocument } from '#filter/core/studio';
import type { Notify } from './use-studio-document.ts';

import { ref } from 'vue';
import { writeFilter } from '#filter/core/studio';
import { saveMapChanges } from '../studio/rules/map-changes.ts';
import { saveBaseRules } from '../studio/rules/base-rules.ts';
import { applySettings, clearSettings, diffSettings, readSettings, writeSettings } from '../studio/rules/user-settings.ts';

type UserSettingsOptions = {
  draft: Ref<FilterDocument>,
  setDocument: (source: string | FilterDocument) => void,
  // Marks what is on screen as saved, so that it no longer counts as an unsaved edit.
  markSaved: () => void,
  notify: Notify,
  confirmAction: (text: string) => Promise<boolean>,
  pages: boolean,
};

// The published site keeps each visitor's edits in the browser.
export function useUserSettings({ draft, setDocument, markSaved, notify, confirmAction, pages }: UserSettingsOptions) {
  const settings = ref(pages ? readSettings() : undefined);
  let published = '';
  let imported = false;

  function showPublished(text: string): void {
    published = text;
    const saved = settings.value;
    imported = saved?.full !== undefined;
    if (saved === undefined) {
      setDocument(text);
    } else if (saved.full === undefined) {
      const { draft: next, missing } = applySettings(text, saved);
      setDocument(next);
      if (missing)
        notify('warning', `Часть настроек (${missing}) сейчас не к чему применить: этих правил нет в свежем фильтре. Они остаются сохранёнными.`);
    } else {
      setDocument(saved.full);
    }

    markSaved();
  }

  function markImported(): void {
    imported = true;
  }

  function remember(changed: boolean): void {
    if (pages === false || (settings.value === undefined && changed === false))
      return;

    const next = imported
      ? { version: 1 as const, savedAt: new Date().toISOString(), full: writeFilter(draft.value), changes: [], removed: [], moved: [], added: [] }
      : diffSettings(published, draft.value, settings.value);
    if (writeSettings(next) === false) {
      notify('warning', 'Браузер не дал сохранить настройки. Фильтр всё равно скачан.');

      return;
    }

    settings.value = next;
    markSaved();
  }

  async function resetSettings(): Promise<void> {
    if (await confirmAction('Удалить свои настройки из этого браузера и вернуть стандартный фильтр?') === false)
      return;

    clearSettings();
    saveBaseRules([]);
    saveMapChanges([]);
    settings.value = undefined;
    showPublished(published);
  }

  return { settings, showPublished, markImported, remember, resetSettings };
}
