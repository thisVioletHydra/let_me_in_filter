import type { Ref } from 'vue';

import { startMetrika } from '#app/metrika.ts';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { readItem, readRecipe, readView, router } from '#app/router.ts';
import { craftGroup, viewPath } from '#shared/catalog/catalog-route.ts';
import { unslug } from '#shared/catalog/slug.ts';
import { readStudioState, writeStudioState } from '#shared/studio/use-studio-state.ts';

const fixedSections = ['Главная', 'Сплетни', 'Секреты PoE', 'Стоимость билда', 'Все предметы', 'Избранное', 'Недавние', 'Уникальные', craftGroup, 'Алмазные самоцветы', 'Лишние дырки', 'Таблички', 'Камни умений', 'Стратегии фарма', 'Получить 100 лвл', 'Крафт', 'Кольцо Кулемака', 'Алмаз суверена', 'Смазка амулетов', 'Уровни карт', 'Путевые камни', 'Награды кампании', 'Мои базы', 'Крафт-дерево', 'Магические базы', 'Метрики', 'Правила крафта'];

// The section lives in the address path (/<section>/<category>) so links and Back work.
// On the root address, the last saved section is used. Names in links are written in Latin letters.
export function useCatalogView(groups: Ref<Map<string, { labels: Set<string> }>>) {
  // Отдельный раздел «Крафт-дерево» переехал в «Базы под крафт» (бывшие «Магические базы»), старые ссылки ведут туда.
  function resolveView(view: { group?: string, category?: string }): { group?: string, category?: string } {
    if (view.group === undefined)
      return view;

    const found = unslug(view.group, [...fixedSections, ...groups.value.keys()]);
    // «Мои базы» теперь часть «Моих правил» рядом с уровнями зон.
    const moved: Record<string, string> = { 'Крафт-дерево': craftGroup, 'Магические базы': craftGroup, 'Мои базы': 'Уровни карт', 'Diamond Jewels': 'Алмазные самоцветы', 'Новости': 'Сплетни', 'novosti': 'Сплетни' };
    const name = found === 'Секреты PoE' && ['echo-of-kalandra', 'missing-uniques', 'unlisted-uniques'].includes(view.category ?? '') ? 'Сплетни' : (moved[found] ?? found);
    if (name === 'Сплетни' && view.category === 'unlisted-uniques')
      return { group: name, category: 'missing-uniques' };

    return { group: name, category: view.category && unslug(view.category, groups.value.get(name)?.labels ?? []) };
  }

  const savedView = readStudioState();
  const linked = resolveView(readView());
  const savedGroup = resolveView({ group: savedView.catalogGroup }).group;
  const group = ref(linked.group ?? savedGroup ?? 'Главная');
  // Ссылка на раздел не должна подхватывать подраздел, сохранённый от другого раздела.
  const category = ref(linked.group ? linked.category ?? '' : savedView.catalogCategory ?? '');
  const folded = ref('');

  watch([group, category], ([nextGroup, nextCategory]) => {
    writeStudioState({ catalogGroup: nextGroup, catalogCategory: nextCategory });
    // An address that already shows this view keeps its recipe or item part.
    const shown = resolveView(readView());
    if ((shown.group ?? 'Все предметы') === nextGroup && (shown.category ?? '') === nextCategory)
      return;

    void router.push(viewPath(nextGroup, nextCategory));
  });

  // Back, Forward and links inside the site.
  watch(() => router.currentRoute.value.path, () => {
    const view = resolveView(readView());
    group.value = view.group ?? 'Все предметы';
    category.value = view.category ?? '';
  });

  // The address is rewritten in place to the short form and to the section actually shown.
  let stopTracking: (() => void) | undefined;
  onBeforeUnmount(() => stopTracking?.());
  onMounted(async () => {
    if (readRecipe() === undefined) {
      const item = readItem();
      if (linked.group === 'Все предметы' && !item)
        writeStudioState({ catalogGroup: group.value, catalogCategory: category.value });

      await router.replace(item ? viewPath(group.value, '', item) : viewPath(group.value, category.value));
    }

    if (import.meta.env.MODE === 'pages' && location.origin === 'https://thisviolethydra.github.io')
      stopTracking = startMetrika(router);
  });

  return { group, category, folded };
}
