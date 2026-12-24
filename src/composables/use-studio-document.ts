import type { Ref } from 'vue';
import type { FilterDocument } from '#filter/core/studio';
import type { Unit } from '#market/economy';
import type { Market } from '#market/snapshot';
import type { useRuleLibrary } from './use-rule-library.ts';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { conditions, parseFilter, writeFilter } from '#filter/core/studio';
import { checkFilter } from '#filter/validation/validate';
import { makeEconomy } from '#market/economy';
import { readMarket } from '#market/snapshot';
import { withBaseRules } from '../studio/base-rules.ts';
import { withMapChanges } from '../studio/map-changes.ts';
import { withChancePreset } from '../studio/chance-preset.ts';
import { readLocalFilter, readPublishedFilter, writeLocalFilter } from '../studio/studio-files.ts';
import { useMarketRefresh } from './use-market-refresh.ts';
import { useUserSettings } from './use-user-settings.ts';

export type Notify = (kind: 'success' | 'error' | 'warning', text: string, report?: boolean) => void;

type StudioDocumentOptions = {
  draft: Ref<FilterDocument>,
  library: ReturnType<typeof useRuleLibrary>,
  notify: Notify,
  confirmAction: (text: string) => Promise<boolean>,
  pages: boolean,
};

export function useStudioDocument({ draft, library, notify, confirmAction, pages }: StudioDocumentOptions) {
  const { example, selected, selectRule, setDocument, visibleRules } = library;

  // Personal base rules save themselves, so they never count as unsaved edits of the draft.
  const edited = computed(() => writeFilter(withChancePreset(draft.value)));
  const savedSource = ref(edited.value);
  const revision = ref<string | null>(null);
  const gameFile = ref('');
  const market = ref<Market>();
  const refresh = useMarketRefresh(market, pages, () => void syncPublishedFilter());

  const economyUnit = ref<Unit>('Chaos');
  const economy = computed(() => market.value ? makeEconomy(market.value) : undefined);

  const connected = ref(false);
  const loading = ref(true);
  const saving = ref(false);

  const source = computed(() => writeFilter(withBaseRules(withMapChanges(withChancePreset(draft.value)))));
  const hasFilterImports = computed(() => /^\s*Import\s/mu.test(source.value));
  const syntaxIssues = computed(() => checkFilter(source.value));
  const syntaxErrors = computed(() => syntaxIssues.value.filter((issue) => issue.severity === 'error').length);
  const syntaxWarnings = computed(() => syntaxIssues.value.length - syntaxErrors.value);
  const dirty = computed(() => edited.value !== savedSource.value);
  const userSettings = useUserSettings({
    draft,
    setDocument,
    markSaved: () => { savedSource.value = edited.value; },
    notify,
    confirmAction,
    pages,
  });
  const { showPublished } = userSettings;

  async function load(mode: 'manual' | 'initial' | 'auto' = 'manual'): Promise<void> {
    const automatic = mode === 'auto';
    const blocked = loading.value || saving.value || dirty.value;
    const canRefresh = connected.value && window.document.hidden === false && blocked === false;
    if (automatic && canRefresh === false)
      return;

    if (mode === 'manual' && dirty.value && !await confirmAction('Перечитать файл и отбросить правки в редакторе?'))
      return;

    const previousRevision = revision.value;
    if (automatic === false)
      loading.value = true;

    try {
      const data = await readLocalFilter();
      if (data === undefined) {
        if (automatic === false)
          connected.value = false;

        return;
      }

      const changed = dirty.value || revision.value !== previousRevision;
      const busy = loading.value || saving.value;
      if (automatic && (changed || busy))
        return;

      const nextMarket = data.market === null || data.market === undefined ? undefined : readMarket(data.market);
      if (automatic === false) {
        setDocument(data.source);
      } else if (data.revision !== previousRevision) {
        const current = selected.value;
        const currentName = example.value;
        const next = parseFilter(data.source);
        const matching = current && next.rules.find((rule) => rule.header === current.header
          && conditions(rule).join('\n') === conditions(current).join('\n'));
        draft.value = next;
        const nextRule = matching ?? visibleRules.value[0] ?? next.rules[0];
        if (nextRule)
          selectRule(nextRule, matching ? currentName : '');
      }

      savedSource.value = edited.value;
      revision.value = data.revision;
      gameFile.value = data.file;
      const previousLeague = market.value?.league;
      if (!automatic || market.value?.fetchedAt !== nextMarket?.fetchedAt)
        market.value = nextMarket;

      if (previousLeague !== market.value?.league && economy.value)
        economyUnit.value = economy.value.preferred;

      connected.value = true;
      if (mode === 'manual')
        notify('success', 'Файл перечитан с диска.');
    } catch (failure) {
      if (automatic === false)
        notify('error', failure instanceof Error ? failure.message : 'Файл игры не удалось открыть.');
    } finally {
      if (automatic === false)
        loading.value = false;
    }
  }

  async function loadPublishedFilter(): Promise<void> {
    try {
      const { source: text, market: snapshot } = await readPublishedFilter();
      if (dirty.value === false)
        showPublished(text);

      market.value = snapshot;
      if (economy.value)
        economyUnit.value = economy.value.preferred;
    } catch {
      notify('error', 'Не удалось загрузить опубликованный фильтр и цены.');
    } finally {
      loading.value = false;
    }
  }

  // Rules come from the published filter, so a newer price snapshot must bring them along.
  // The filter is only replaced when it matches the snapshot on screen and the draft has no edits.
  async function syncPublishedFilter(): Promise<void> {
    if (dirty.value) {
      notify('warning', 'Цены обновились, но в редакторе есть правки. Скачай свежий фильтр или перезагрузи страницу.');

      return;
    }

    try {
      const { source: text, market: snapshot } = await readPublishedFilter();
      if (dirty.value || market.value?.fetchedAt !== snapshot.fetchedAt)
        return;

      showPublished(text);
    } catch {
      notify('warning', 'Не удалось обновить опубликованный фильтр в соответствии с новыми ценами.');
    }
  }

  function refreshLocalFilter(): void {
    void load('auto');
  }

  function preflight(): boolean {
    if (syntaxErrors.value > 0)
      notify('error', 'Исправь ошибки синтаксиса перед сохранением или экспортом.', true);
    else if (syntaxWarnings.value > 0)
      notify('warning', `Предупреждений синтаксиса: ${syntaxWarnings.value}.`, true);

    return syntaxErrors.value === 0;
  }

  async function save(): Promise<void> {
    const text = source.value;
    if (preflight() === false || saving.value || connected.value === false)
      return;

    saving.value = true;
    try {
      revision.value = await writeLocalFilter({ source: text, revision: revision.value });
      savedSource.value = edited.value;
      notify('success', 'Записано в папку игры. Обнови фильтр в PoE 2.');
    } catch (failure) {
      notify('error', failure instanceof Error ? failure.message : 'Не удалось сохранить.');
    } finally {
      saving.value = false;
    }
  }

  function exportFilter(): void {
    if (preflight() === false)
      return;

    const url = URL.createObjectURL(new Blob([source.value], { type: 'text/plain;charset=utf-8' }));
    const link = window.document.createElement('a');
    link.href = url;
    link.download = 'let_me_in.filter';
    link.click();
    userSettings.remember(dirty.value);
    notify('success', 'Фильтр подготовлен к скачиванию.');
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // The public filter on pathofexile.com is shared, so it takes the fresh publication without personal rules.
  async function copyForGgg(): Promise<void> {
    const text = readPublishedFilter().then(({ source: published }) => {
      const shared = writeFilter(withChancePreset(parseFilter(published), true));
      if (checkFilter(shared).some((issue) => issue.severity === 'error'))
        throw new Error('invalid filter');
      return new Blob([shared], { type: 'text/plain' });
    });

    try {
      // Safari only allows the write inside the click, so the clipboard gets a promise.
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
      notify('success', 'Общий фильтр со свежими ценами скопирован, без твоих личных настроек. Вставь его на сайте GGG.');
    } catch {
      notify('error', 'Не удалось скопировать фильтр. Обнови страницу и попробуй ещё раз.');
    }
  }

  async function importFilter(event: Event): Promise<void> {
    if (!(event.target instanceof HTMLInputElement))
      return;

    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined || (dirty.value && await confirmAction('Заменить черновик импортированным фильтром?') === false))
      return;

    try {
      const text = await file.text();
      if (parseFilter(text).rules.length === 0) {
        notify('error', 'В файле не найдено ни одного блока Show или Hide.');

        return;
      }

      setDocument(text);
      userSettings.markImported();
      if (preflight())
        notify('success', `Открыт ${file.name}.`);
    } catch {
      notify('error', 'Не удалось открыть выбранный файл.');
    }
  }

  function warnBeforeLeaving(event: BeforeUnloadEvent): void {
    if (dirty.value)
      event.preventDefault();
  }

  let refreshInterval: number | undefined;
  onMounted(() => {
    window.addEventListener('beforeunload', warnBeforeLeaving);
    if (pages) {
      void loadPublishedFilter();

      return;
    }

    window.addEventListener('focus', refreshLocalFilter);
    refreshInterval = window.setInterval(refreshLocalFilter, 10_000);
    void load('initial');
  });
  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    window.removeEventListener('focus', refreshLocalFilter);
    window.clearInterval(refreshInterval);
  });

  return {
    pages,
    connected,
    loading,
    saving,
    dirty,
    gameFile,
    market,
    refresh,
    economy,
    economyUnit,
    source,
    hasFilterImports,
    syntaxIssues,
    syntaxErrors,
    syntaxWarnings,
    load,
    save,
    importFilter,
    exportFilter,
    copyForGgg,
    settings: userSettings.settings,
    resetSettings: userSettings.resetSettings,
  };
}
