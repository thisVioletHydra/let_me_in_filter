// Английская версия живёт под /en/: те же экраны, интерфейс переводится словарём (translate-dom.ts).
export const english = typeof window !== 'undefined'
  && window.location.pathname.startsWith(`${import.meta.env?.BASE_URL}en/`);

export const siteBase = `${import.meta.env?.BASE_URL ?? '/'}${english ? 'en/' : ''}`;
