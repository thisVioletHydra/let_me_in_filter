import type { Router } from 'vue-router';

const counter = 116296571;

export function startMetrika(router: Router): void {
  const queue: unknown[][] = [];
  const tracker = Object.assign(window, {
    ym: Object.assign((...args: unknown[]) => queue.push(args), { a: queue, l: Date.now() }),
  });

  tracker.ym(counter, 'init', { defer: true, webvisor: false, clickmap: false, trackLinks: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
  document.head.append(script);

  let referer = document.referrer;

  function hit(): void {
    const url = location.origin + location.pathname;
    tracker.ym(counter, 'hit', url, { referer });
    referer = url;
  }

  hit();
  const stop = router.afterEach((to, from, failure) => {
    if (!failure && to.path !== from.path)
      hit();
  });

  script.onerror = stop;
}
