// Background downloads wait for a moment when the visitor needs nothing from the network.

type Connection = { saveData?: boolean, effectiveType?: string };

export function slowNetwork(): boolean {
  const { connection } = navigator as Navigator & { connection?: Connection };

  return Boolean(connection?.saveData) || (connection?.effectiveType ?? '4g') !== '4g';
}

let lastRequest = 0;
let watching = false;

function watchRequests(): void {
  if (watching)
    return;

  watching = true;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
      // The background download of graphics itself does not count.
      if (entry.initiatorType !== 'fetch' || !/\.(?:bin|webp)$/u.test(entry.name))
        lastRequest = Math.max(lastRequest, entry.responseEnd);
    }
  }).observe({ type: 'resource' });
}

// Resolves when the page is ready and visible, nothing has been loading for a while
// and the browser is idle.
export async function quiet(pause = 1500): Promise<void> {
  watchRequests();
  do {
    await new Promise(resolve => setTimeout(resolve, pause));
  } while (window.lootBoot || document.hidden || performance.now() - lastRequest < pause);

  await new Promise<void>((resolve) => {
    if (window.requestIdleCallback)
      window.requestIdleCallback(() => resolve(), { timeout: 5000 });
    else
      resolve();
  });
}
