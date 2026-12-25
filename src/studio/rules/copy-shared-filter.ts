import type { Notify } from '../../composables/use-studio-document.ts';

import { parseFilter, writeFilter } from '#filter/core/studio';
import { checkFilter } from '#filter/validation/validate';
import { withChancePreset } from './chance-preset.ts';
import { readPublishedFilter } from './studio-files.ts';

// The public filter on pathofexile.com is shared, so it takes the fresh publication without personal rules.
export async function copySharedFilter(notify: Notify): Promise<void> {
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
