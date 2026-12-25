import type { Ref } from 'vue';

import { onBeforeUnmount, onMounted, watch } from 'vue';
import { craftHash, readCraftHash } from '../studio/catalog/catalog-hash.ts';
import { slug } from '../studio/catalog/slug.ts';

type RecipeView<Way extends string> = {
  current: Ref<string>
  mode: Ref<Way>
  routes: Ref<{ id: Way }[]>
  names: string[]
  select: (name: string) => void
  copy: (text: string) => void
};

// Держит адрес в виде #craft/<база>/<стратегия> и копирует его для друзей.
export function useRecipeLink<Way extends string>({ current, mode, routes, names, select, copy }: RecipeView<Way>): () => void {
  // Стратегия по умолчанию в адрес не пишется.
  function address(): string {
    const usual = routes.value[0]?.id ?? mode.value;

    return craftHash(slug(current.value), mode.value === usual ? '' : mode.value);
  }

  function openLinked(): void {
    const link = readCraftHash();
    const name = names.find(base => slug(base) === link?.base);
    if (name === undefined)
      return;

    select(name);
    mode.value = routes.value.find(route => route.id === link?.way)?.id ?? mode.value;
  }

  openLinked();
  onMounted(() => window.addEventListener('popstate', openLinked));
  onBeforeUnmount(() => window.removeEventListener('popstate', openLinked));
  watch([current, mode], () => {
    if (window.location.hash !== address())
      window.history.replaceState(null, '', address());
  });

  return () => copy(window.location.origin + window.location.pathname + address());
}
