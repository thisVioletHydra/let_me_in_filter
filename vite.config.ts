/* eslint-disable antfu/no-import-dist */
import type { UserConfig } from 'vite';

import process, { env } from 'node:process';
import { defineConfig } from 'vite';
import { classicPostcss } from './libs/vite-postcss/dist/index.esm.js';
import { listPlugins } from './vite.plugins';

import 'dotenv/config';

const debugMode = String(process.env.IDP_THEME_DEVMODE).toLocaleUpperCase();
const debugFlag = debugMode === 'ON';

function postcssBundler() {
  const answer = classicPostcss({
    isDevelopmentMode: false,
    kickCssnano: true,
    hexToRgba: true,
  }) ?? {};

  return answer;
}

export default defineConfig(async ({ mode }: UserConfig): Promise<UserConfig> => {
  console.clear();

  return {

    css: {
      devSourcemap: debugFlag,
      postcss: postcssBundler(),
    },

    define: {
      __ENV_MODE__: debugMode,
      __MODE__: debugFlag,
    },

    logLevel: 'info',
    optimizeDeps: {
      entries: './src',
      exclude: ['./backup', '*.html', './playground'],
    },

    plugins: listPlugins(mode),

    server: {
      strictPort: true,
      watch: { awaitWriteFinish: false },
    },
  };
});
