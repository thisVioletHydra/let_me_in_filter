// Английская версия живёт под /en/: те же экраны, интерфейс переводится словарём (translate-dom.ts).
export const english = typeof window !== 'undefined'
  && window.location.pathname.startsWith(`${import.meta.env?.BASE_URL}en/`);

export const siteBase = `${import.meta.env?.BASE_URL ?? '/'}${english ? 'en/' : ''}`;

const choice = 'loot-language';
// На этих языках интерфейса по-русски читают; остальным открываем английскую версию.
const readsRussian = /^(?:ru|uk|be|kk|ky)\b/iu;
// Роботы поиска приходят с английским браузером: без этого русские страницы выпали бы из индекса.
const robot = /bot|crawl|spider|slurp|inspectiontool|lighthouse/iu;

export function followLanguage(): void {
  const { pathname, search, hash } = window.location;
  if (english || import.meta.env.MODE !== 'pages' || robot.test(navigator.userAgent))
    return;

  const saved = localStorage.getItem(choice);
  if (saved === 'ru' || (saved === null && readsRussian.test(navigator.language)))
    return;

  const base = import.meta.env.BASE_URL;
  window.location.replace(`${base}en/${pathname.slice(base.length)}${search}${hash}`);
}

export function switchLanguage(): void {
  localStorage.setItem(choice, english ? 'ru' : 'en');
  const { pathname, search } = window.location;
  const rest = pathname.slice(siteBase.length);
  window.location.assign(`${import.meta.env.BASE_URL}${english ? '' : 'en/'}${rest}${search}`);
}
