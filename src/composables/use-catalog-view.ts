import type { Ref } from 'vue';

import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { craftGroup, readCraftHash, readHashView, viewHash } from '../studio/catalog/catalog-hash.ts';
import { unslug } from '../studio/catalog/slug.ts';
import { readStudioState, writeStudioState } from './use-studio-state.ts';

const fixedSections = ['Все предметы', 'Избранное', 'Недавние', 'Уникальные', craftGroup, 'Diamond Jewels', 'Лишние дырки', 'Таблички', 'Стратегии фарма', 'Кольцо Кулемака', 'Алмаз суверена', 'Уровни карт', 'Мои базы', 'Крафт-дерево', 'Метрики'];

// The section lives in the address hash (#group=…&category=…) so links and Back work.
// Without a hash, the last saved section is used. Names in links are written in Latin letters.
export function useCatalogView(groups: Ref<Map<string, { labels: Set<string> }>>) {
  // Отдельный раздел «Крафт-дерево» переехал в «Магические базы», старые ссылки ведут туда.
  function resolveView(view: { group?: string, category?: string }): { group?: string, category?: string } {
    if (view.group === undefined)
      return view;

    const found = unslug(view.group, [...fixedSections, ...groups.value.keys()]);
    // «Мои базы» теперь часть «Моих правил» рядом с уровнями зон.
    const moved: Record<string, string> = { 'Крафт-дерево': craftGroup, 'Мои базы': 'Уровни карт' };
    const name = moved[found] ?? found;

    return { group: name, category: view.category && unslug(view.category, groups.value.get(name)?.labels ?? []) };
  }

  const savedView = readStudioState();
  const hashView = resolveView(readHashView());
  const savedGroup = resolveView({ group: savedView.catalogGroup }).group;
  const group = ref(hashView.group ?? savedGroup ?? 'Все предметы');
  const category = ref(hashView.category ?? savedView.catalogCategory ?? '');
  const folded = ref('');

  watch([group, category], ([nextGroup, nextCategory]) => {
    writeStudioState({ catalogGroup: nextGroup, catalogCategory: nextCategory });
    // A link that already shows this view keeps its recipe or item part.
    const shown = resolveView(readHashView());
    if ((shown.group ?? 'Все предметы') === nextGroup && (shown.category ?? '') === nextCategory)
      return;

    window.history.pushState(null, '', viewHash(nextGroup, nextCategory));
  });

  // Old links with Cyrillic names are rewritten in place to the short form.
  function shortenAddress(): void {
    const { group: name, category: label } = resolveView(readHashView());
    if (name === undefined || readCraftHash())
      return;

    const item = new URLSearchParams(window.location.hash.slice(1)).get('item');
    let hash = viewHash(name, label ?? '');
    // A shared item link keeps its full form: without a group the saved section would take over.
    if (item && !hash.startsWith('#'))
      return;

    if (item)
      hash += '&' + new URLSearchParams({ item });

    window.history.replaceState(null, '', hash);
  }

  function onPopState(): void {
    const view = resolveView(readHashView());
    group.value = view.group ?? 'Все предметы';
    category.value = view.category ?? '';
  }

  onMounted(() => {
    shortenAddress();
    window.addEventListener('popstate', onPopState);
  });
  onBeforeUnmount(() => window.removeEventListener('popstate', onPopState));

  return { group, category, folded };
}
