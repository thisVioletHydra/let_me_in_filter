import type { UserConfig } from 'vite';

import { graphics } from './src/build/graphics.ts';
import { autoClean } from './src/build/junk.ts';
import { studioBuild } from './src/build/studio-build.ts';
import { studioLocal } from './src/build/studio-local.ts';
import { defineConfig, loadEnv } from 'vite';

import process from 'node:process';
import vue from '@vitejs/plugin-vue';

// The site is rebuilt every 30 minutes with new prices. Libraries and static game data
// live in their own chunks, so a returning visitor keeps them cached between builds.
const build: UserConfig['build'] = {
  cssMinify: 'lightningcss',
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

// Lightning CSS (Rust) parses, prefixes and minifies every stylesheet instead of PostCSS.
const css: UserConfig['css'] = { transformer: 'lightningcss' };

export default defineConfig(({ mode }): UserConfig => {
  console.clear();

  // Not awaited: a failed or slow cleanup must never hold the build or the dev server.
  if (process.env.CI === undefined) {
    void autoClean().catch((error: unknown) => console.warn('Пылесос не отработал:', error));
  }

  if (mode === 'pages') {
    return {
      base: '/let_me_in_filter/',
      publicDir: 'pages-data',
      build,
      css,
      plugins: [vue(), graphics(), studioBuild()],
    };
  }

  const { LOOT_STUDIO_FILE: gameFile } = loadEnv(mode, process.cwd(), 'LOOT_STUDIO_FILE');

  return {
    build,
    css,
    plugins: [vue(), graphics(), studioBuild(), studioLocal(gameFile)],
    server: {
      host: '127.0.0.1',
      strictPort: true,
      watch: { awaitWriteFinish: false },
    },
  };
});
