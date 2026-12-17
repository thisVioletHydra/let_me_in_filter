import type { UserConfig } from 'vite';

import { studioBuild } from '#studio/studio-build';
import { studioLocal } from '#studio/studio-local';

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
