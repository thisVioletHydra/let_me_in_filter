import type { UserConfig } from 'vite';

import { studioBuild } from '#studio/studio-build';
import { studioLocal } from '#studio/studio-local';
import { defineConfig, loadEnv } from 'vite';

import process from 'node:process';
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
