import type { Notify } from './use-studio-document.ts';

import { parseFilter, writeFilter } from '#filter/core/studio';
import { checkFilter } from '#filter/validation/validate';
import { withChancePreset } from '../../features/chance/chance-preset.ts';
import { withCraftBases } from '../../features/craft-bases/craft-bases.ts';
import { readPublishedFilter } from './studio-files.ts';

import commit from 'virtual:studio-commit';

// The game prints the Version field of an online filter when it loads. It repeats the site version under the logo.
function siteVersion(): string | undefined {
  if (commit === null)
    return undefined;

  const date = new Date(commit.date);
  const pad = (value: number): string => String(value).padStart(2, '0');

  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}-${commit.hash}`;
}

// The public filter on pathofexile.com is shared, so it takes the fresh publication without personal rules.
export async function copySharedFilter(notify: Notify): Promise<void> {
  const text = readPublishedFilter().then(({ source: published }) => {
    const shared = writeFilter(withCraftBases(withChancePreset(parseFilter(published), true), true));
    if (checkFilter(shared).some((issue) => issue.severity === 'error'))
      throw new Error('invalid filter');

    return new Blob([shared], { type: 'text/plain' });
  });

  try {
    // Safari only allows the write inside the click, so the clipboard gets a promise.
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
    const version = siteVersion();
    const copied = 'Общий фильтр со свежими ценами скопирован, без твоих личных настроек. Вставь его на сайте GGG.';
    if (version === undefined)
      notify('success', copied);
    else
      notify('success', `${copied} Потом скопируй версию ${version} и вставь в поле Version.`, false, version);
  } catch {
    notify('error', 'Не удалось скопировать фильтр. Обнови страницу и попробуй ещё раз.');
  }
}
