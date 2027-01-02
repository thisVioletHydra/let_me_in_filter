import { VueQueryPlugin } from '@tanstack/vue-query';
import { createApp } from 'vue';
import { pinia } from '#shared/pinia.ts';
import { queryClient } from './queries.ts';
import { bootProgress } from './boot.ts';
import { router } from './router.ts';
import { watchRelease } from './watch-release.ts';
import { english, followLanguage } from '#i18n/locale.ts';
import { loadWords, translatePage } from '#i18n/translate-dom.ts';

import commit from 'virtual:studio-commit';
import App from './App.vue';

import '@fontsource-variable/manrope/index.css';
import './styles/app.css';
import '#features/editor/editor.css';
import './styles/midnight.css';
import '#features/editor/editor-midnight.css';
import './styles/page.css';
import './styles/theme.css';

function start(): void {
  const app = createApp(App).use(router).use(pinia).use(VueQueryPlugin, { queryClient });

  function mount(): void {
    app.mount('#app');
    if (import.meta.env.MODE === 'pages') {
      watchRelease((history) => {
        app.unmount();
        if (history !== router.options.history)
          router.options.history.destroy();
      });
    }
  }

  void Promise.all([router.isReady(), english ? loadWords() : undefined]).then(mount, mount);
}

// A newly imported entry waits for the running app to finish switching its styles.
const initial = window.lootRelease === undefined;
if (initial)
  followLanguage();

window.lootRelease = { start, history: router.options.history, hash: commit?.hash, entry: import.meta.url };

if (initial) {
  if (english)
    translatePage();

  bootProgress();
  start();
  if (import.meta.env.MODE === 'pages' && 'serviceWorker' in navigator)
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}unique-icons-sw.js`);
}
