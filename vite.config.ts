import type { UserConfig } from 'vite';

import { studioBuild } from '#studio/studio-build';
import { studioLocal } from '#studio/studio-local';
import { defineConfig, loadEnv } from 'vite';

import process from 'node:process';
import childProcess from 'node:child_process';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }): UserConfig => {
  console.clear();

  if (mode === 'pages') {
    return {
      base: '/let_me_in_filter/',
      publicDir: 'pages-data',
      plugins: [vue(), studioBuild()],
    };
  }

  // The Mac app is only the Expedition price checker, not the whole studio.
  if (mode === 'desktop') {
    return {
      root: 'desktop',
      publicDir: false,
      // Shown under the hotkey, so an outdated install is visible at a glance.
      define: {
        __BUILD__: JSON.stringify(`${process.env.EXPEDITION_VERSION ? `${process.env.EXPEDITION_VERSION} · ` : ''}${childProcess.execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim()} · ${new Date().toLocaleDateString('ru-RU')}`),
      },
      plugins: [vue()],
      build: {
        outDir: '../dist-desktop',
        emptyOutDir: true,
        // Windows shows prices in a second page; the Mac build simply never opens it.
        rollupOptions: { input: ['desktop/index.html', 'desktop/overlay.html'] },
      },
      server: { host: '127.0.0.1', port: 5174, strictPort: true },
    };
  }

  const { LOOT_STUDIO_FILE: gameFile } = loadEnv(mode, process.cwd(), 'LOOT_STUDIO_FILE');

  return {
    plugins: [vue(), studioBuild(), studioLocal(gameFile)],
    server: {
      host: '127.0.0.1',
      strictPort: true,
      watch: { awaitWriteFinish: false },
    },
  };
});
