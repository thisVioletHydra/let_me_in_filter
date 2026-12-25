import type { UserConfig } from 'vite';

import { studioBuild } from '#studio/studio-build';
import { studioLocal } from '#studio/studio-local';
import { defineConfig, loadEnv } from 'vite';

import process from 'node:process';
import vue from '@vitejs/plugin-vue';

// The site is rebuilt every 30 minutes with new prices. Libraries and static game data
// live in their own chunks, so a returning visitor keeps them cached between builds.
const build: UserConfig['build'] = {
  rolldownOptions: {
    output: {
      codeSplitting: {
        groups: [
          { name: 'vendor', test: /node_modules/u },
          { name: 'game-data', test: /base-names\.ru\.json|poe2-base-types\.json|item-icons\/index\.json/u },
        ],
      },
    },
  },
};

export default defineConfig(({ mode }): UserConfig => {
  console.clear();

  if (mode === 'pages') {
    return {
      base: '/let_me_in_filter/',
      publicDir: 'pages-data',
      build,
      plugins: [vue(), studioBuild()],
    };
  }

  const { LOOT_STUDIO_FILE: gameFile } = loadEnv(mode, process.cwd(), 'LOOT_STUDIO_FILE');

  return {
    build,
    plugins: [vue(), studioBuild(), studioLocal(gameFile)],
    server: {
      host: '127.0.0.1',
      strictPort: true,
      watch: { awaitWriteFinish: false },
    },
  };
});
