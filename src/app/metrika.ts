import type { Router } from 'vue-router';

const counter = 116296571;

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void,
  }
}

function install(): void {
  const queue: unknown[][] = [];
  window.ym = Object.assign((...args: unknown[]) => queue.push(args), { a: queue, l: Date.now() });

  window.ym?.(counter, 'init', { defer: true, webvisor: false, clickmap: false, trackLinks: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
  script.onerror = () => delete window.ym;
  document.head.append(script);
}

export function startMetrika(router: Router): () => void {
  const initial = window.ym === undefined;
  if (initial)
    install();

  let referer = initial ? document.referrer : location.origin + location.pathname;

  function hit(): void {
    const url = location.origin + location.pathname;
    window.ym?.(counter, 'hit', url, { referer });
    referer = url;
  }

  if (initial)
    hit();

  return router.afterEach((to, from, failure) => {
    if (!failure && to.path !== from.path)
      hit();
  });
}
