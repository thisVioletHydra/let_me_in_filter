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

export function bootDone(): void {
  window.lootBoot?.done();
}
