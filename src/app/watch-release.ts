import type { RouterHistory } from 'vue-router';

import { capture } from './handover.ts';
import { hideUpdateToast, showUpdateToast } from './update-toast.ts';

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

// A pause long enough that nobody is in the middle of a click or a word.
const quiet = 2500;
// A notice that has waited this long steps aside; it comes back for the change itself.
const patience = 8000;

// Unsaved work, an open window of choice, a thing on the cursor or a field being typed in.
function busy(): boolean {
  return document.querySelector('[data-update-blocked], dialog[open], [aria-modal="true"], .picker[open], input:focus, textarea:focus, select:focus') !== null;
}

// Everything of the new build is downloaded before anything on the screen changes.
async function download(release: Release): Promise<string[]> {
  const response = await fetch(`${base}offline-files.json`, { cache: 'no-cache', signal: AbortSignal.timeout(10_000) });
  const list = response.ok ? await response.json() as string[] : [];
  const files = [...new Set([...list, release.entry, ...release.styles])];
  await Promise.allSettled(files.map(async file => (await fetch(base + file)).blob()));

  return files;
}

// The new app says when its first screen is drawn (boot.ts).
function ready(): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      window.clearTimeout(timeout);
      window.removeEventListener('loot-ready', done);
      resolve();
    };
    const timeout = window.setTimeout(done, 8000);
    window.addEventListener('loot-ready', done);
  });
}

export function watchRelease(dispose: (history: RouterHistory) => void): void {
  const listeners = new AbortController();
  let checking = false;
  let touched = Date.now();

  for (const type of ['pointerdown', 'pointerup', 'keydown', 'input', 'wheel', 'touchstart', 'scroll'])
    window.addEventListener(type, () => (touched = Date.now()), { capture: true, passive: true, signal: listeners.signal });

  // A hidden tab, a pause, or a move to another section.
  function safeMoment(): Promise<void> {
    const path = window.location.pathname;
    const since = Date.now();

    return new Promise((resolve) => {
      const look = () => {
        const moved = window.location.pathname !== path && Date.now() - touched > 600;
        const paused = moved || Date.now() - touched > quiet;
        if (!busy() && (document.hidden || paused)) {
          window.clearInterval(wait);
          document.removeEventListener('visibilitychange', look);
          resolve();
        } else if (Date.now() - since > patience) {
          hideUpdateToast();
        }
      };
      const wait = window.setInterval(look, 500);
      document.addEventListener('visibilitychange', look);
    });
  }

  async function check(): Promise<void> {
    if (checking)
      return;

    checking = true;
    const added: HTMLLinkElement[] = [];
    let still: ReturnType<typeof capture> | undefined;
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

      showUpdateToast();
      const files = await download(release);
      await safeMoment();
      showUpdateToast();

      // Styles of lazy screens carry a full address. One that the new build still uses stays:
      // the new app sees it on the page and does not add it again.
      const previous = [...document.querySelectorAll<HTMLLinkElement>(`link[rel="stylesheet"][href*="${base}assets/"]`)]
        .filter(link => !files.some(file => link.href.endsWith(file) && !release.styles.includes(file)));

      for (const style of release.styles)
        added.push(await loadStyle(style));

      await import(/* @vite-ignore */ base + release.entry);
      const next = window.lootRelease;
      if (next?.hash !== release.hash || busy())
        return;

      window.clearInterval(timer);
      listeners.abort();
      const drawn = ready();
      still = capture();
      dispose(next.history);
      still.cover();
      // The old styles stay under the new ones while the copy of the old screen is up.
      added.splice(0).forEach(link => link.media = 'all');
      next.start();
      await drawn;
      still.reveal();
      previous.forEach(link => link.remove());
      navigator.serviceWorker?.controller?.postMessage('refresh-offline');
    } catch (error) {
      console.warn('Не удалось обновить студию', error);
    } finally {
      hideUpdateToast();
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
