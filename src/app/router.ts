import { createRouter, createWebHistory } from 'vue-router';
import { craftGroup, pathFromHash } from '../shared/catalog/catalog-route.ts';
import { siteBase } from '../i18n/locale.ts';

// Разделы переключает сам каталог по адресу, поэтому у маршрутов нет своих страниц.
const component = { render: () => null };

export const router = createRouter({
  history: createWebHistory(siteBase),
  routes: [
    { name: 'craft', path: '/craft/:base?/:way?', component },
    { name: 'item', path: '/:section?/item/:item', component },
    { name: 'view', path: '/:section?/:category?/:route?', component },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  const path = pathFromHash(to.hash);

  return path === undefined ? true : { path, replace: true };
});

function param(name: string): string | undefined {
  const value = router.currentRoute.value.params[name];

  return typeof value === 'string' && value ? value : undefined;
}

// Что сейчас названо в адресе. Значения читаются реактивно.
export function readView(): { group?: string, category?: string } {
  const { name } = router.currentRoute.value;
  if (name === 'craft')
    return { group: craftGroup };

  // Ссылка на предмет без раздела открывает его в общем каталоге.
  const group = param('section') ?? (name === 'item' ? 'Все предметы' : undefined);

  const category = [param('category'), param('route')].filter(Boolean).join('/');

  return { group, category: category || undefined };
}

export function readItem(): string | undefined {
  return param('item');
}

export function readRecipe(): { base: string, way: string } | undefined {
  if (router.currentRoute.value.name !== 'craft')
    return undefined;

  return { base: param('base') ?? '', way: param('way') ?? '' };
}
