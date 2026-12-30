import type { Ref } from 'vue';

import { watch } from 'vue';
import { readRecipe, router } from '../../app/router.ts';
import { craftPath, viewUrl } from '../../shared/catalog/catalog-route.ts';
import { slug } from '../../shared/catalog/slug.ts';

type RecipeView<Way extends string> = {
  current: Ref<string>
  mode: Ref<Way>
  general: Ref<boolean>
  routes: Ref<{ id: Way }[]>
  names: string[]
  select: (name: string) => void
  copy: (text: string) => void
};

// Держит адрес в виде /craft/<база>/<стратегия> и копирует его для друзей.
export function useRecipeLink<Way extends string>({ current, mode, general, routes, names, select, copy }: RecipeView<Way>): () => void {
  // Стратегия по умолчанию в адрес не пишется.
  function address(): string {
    if (general.value)
      return craftPath();

    const usual = routes.value[0]?.id ?? mode.value;

    return craftPath(slug(current.value), mode.value === usual ? '' : mode.value);
  }

  function openLinked(): void {
    const link = readRecipe();
    const name = names.find(base => slug(base) === link?.base);
    if (name === undefined) {
      if (link && !link.base)
        general.value = true;

      return;
    }

    select(name);
    mode.value = routes.value.find(route => route.id === link?.way)?.id ?? mode.value;
  }

  openLinked();
  watch(() => router.currentRoute.value.path, openLinked);
  watch([current, mode, general], () => {
    if (router.currentRoute.value.path !== address())
      void router.replace(address());
  });

  return () => copy(viewUrl(address()));
}
