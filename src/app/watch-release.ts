import type { RouterHistory } from 'vue-router';

import commit from 'virtual:studio-commit';

declare global {
  interface Window {
    lootRelease?: { start: () => void, history: RouterHistory, hash: string | undefined },
  }
}

const base = import.meta.env.BASE_URL;
const interval = 30_000;

type Release = { hash: string, entry: string, styles: string[] };

function validRelease(value: unknown): value is Release {
  if (!value || typeof value !== 'object')
    return false;

  return 'hash' in value && typeof value.hash === 'string'
    && 'entry' in value && typeof value.entry === 'string' && /^assets\/[\w.-]+\.js$/u.test(value.entry)
    && 'styles' in value && Array.isArray(value.styles) && value.styles.length > 0
    && value.styles.every(style => typeof style === 'string' && /^assets\/[\w.-]+\.css$/u.test(style));
}

function loadStyle(href: string): Promise<HTMLLinkElement> {
  const link = document.createElement('link');
  link.href = base + href;
  link.rel = 'stylesheet';
  link.media = 'not all';

  return new Promise((resolve, reject) => {
    link.onload = () => resolve(link);
    link.onerror = () => {
      link.remove();
      reject(new Error('Не загрузился стиль ' + href));
    };
    document.head.append(link);
  });
}

function interacting(): boolean {
  const blocked = document.querySelector('[data-update-blocked], dialog[open], .picker[open], input:focus, textarea:focus, select:focus');
  const searches = document.querySelectorAll<HTMLInputElement>('input[type="search"]:not([data-update-kept])');

  return document.hidden || blocked !== null || [...searches].some(input => input.value && input.getClientRects().length);
}

export function watchRelease(dispose: (history: RouterHistory) => void): void {
  const listeners = new AbortController();
  let checking = false;

  async function check(): Promise<void> {
    if (checking || interacting())
      return;

    checking = true;
    const added: HTMLLinkElement[] = [];
    try {
      const response = await fetch(`${base}release.json?t=${Math.floor(Date.now() / interval)}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok)
        return;

      const release: unknown = await response.json();
      if (!validRelease(release) || release.hash === commit?.hash)
        return;

      const previous = document.querySelectorAll<HTMLLinkElement>(`link[rel="stylesheet"][href^="${base}assets/"]`);

      for (const style of release.styles)
        added.push(await loadStyle(style));

      await import(/* @vite-ignore */ base + release.entry);
      const next = window.lootRelease;
      if (next?.hash !== release.hash || interacting())
        return;

      window.clearInterval(timer);
      listeners.abort();
      dispose(next.history);
      previous.forEach(link => link.remove());
      added.splice(0).forEach(link => link.media = 'all');
      next.start();
      navigator.serviceWorker?.controller?.postMessage('refresh-offline');
    } catch (error) {
      console.warn('Не удалось обновить студию', error);
    } finally {
      added.forEach(link => link.remove());
      checking = false;
    }
  }

  function tick(): void {
    void check();
  }

  const timer = window.setInterval(tick, interval);
  document.addEventListener('visibilitychange', tick, { signal: listeners.signal });
  window.addEventListener('online', tick, { signal: listeners.signal });
}
