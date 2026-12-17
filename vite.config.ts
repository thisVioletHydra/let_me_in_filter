import type { UserConfig } from 'vite';

import { studioBuild } from '#filter/studio-build';
import { studioLocal } from '#filter/studio-local';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import 'dotenv/config';

export default defineConfig((): UserConfig => {
  console.clear();

  return {
    plugins: [vue(), studioBuild(), studioLocal()],

    server: {
      host: '127.0.0.1',
      strictPort: true,
      watch: { awaitWriteFinish: false },
    },
  };
});
