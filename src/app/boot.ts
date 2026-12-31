// The loading screen is in index.html so that it shows from the first frame. Here the app moves and removes it.
declare global {
  interface Window {
    lootBoot?: { step: () => void, done: () => void },
  }
}

// The code has arrived; the published filter and prices are still on their way.
export function bootProgress(): void {
  window.lootBoot?.step();
}

export async function bootDone(signal: AbortSignal): Promise<void> {
  // The first .catalog is the running app's; during an update a still copy of the old one follows it.
  const catalog = document.querySelector<HTMLElement>('.catalog');
  if (catalog && catalog.style.display !== 'none')
    await firstScreen(catalog);

  if (signal.aborted)
    return;

  window.lootBoot?.done();
  window.dispatchEvent(new Event('loot-ready'));
  if (import.meta.env.MODE === 'pages') {
    void import('./graphics.ts')
      .then(graphics => graphics.warmGraphics(signal))
      .catch(error => console.warn('Фоновая загрузка графики прервана', error));
  }
}

function firstScreen(catalog: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const timeout = window.setTimeout(finish, 1800);
    const observer = new MutationObserver(check);
    let images: IntersectionObserver | undefined;

    function finish(): void {
      clearTimeout(timeout);
      observer.disconnect();
      images?.disconnect();
      resolve();
    }

    function check(): void {
      const sections = catalog.querySelectorAll<HTMLElement>(':scope > section:not(.uniques-loading)');
      if (![...sections].some(section => section.getClientRects().length))
        return;

      observer.disconnect();
      const targets = [...catalog.querySelectorAll('img')];
      if (targets.length === 0)
        return finish();

      images = new IntersectionObserver((entries) => {
        images?.disconnect();
        const sources = new Set<string>();
        const visible = entries.flatMap(({ target, isIntersecting }) => {
          if (!(target instanceof HTMLImageElement) || !isIntersecting)
            return [];

          target.fetchPriority = 'high';
          target.loading = 'eager';
          if (!target.src && target.dataset.src)
            target.src = target.dataset.src;

          if (sources.has(target.src))
            return [];

          sources.add(target.src);

          return [target.decode()];
        });
        void Promise.allSettled(visible).then(finish, finish);
      });

      for (const image of targets)
        images.observe(image);
    }

    observer.observe(document.body, { childList: true, subtree: true });
    check();
  });
}
