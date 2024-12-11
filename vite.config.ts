import type { UserConfig } from 'vite';

import process, { env } from 'node:process';
import { defineConfig } from 'vite';
import { classicPostcss } from './libs/vite-postcss/dist/index.esm.js';
import { listPlugins } from './vite.plugins';

import { preloaderEnvironment } from './viteConfig/IDPThemeArchiver/build/preloaderEnvironment';
import { preRenderedAsset } from './viteConfig/preRenderedAsset';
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
  // console.log(`[LOG] debugFlag`, `<${typeof debugFlag}>`, debugFlag);
  // console.log(`[LOG] debugMode`, `<${typeof debugMode}>`, debugMode);
  await preloaderEnvironment();

  return {
    build: {
      chunkSizeWarningLimit: 2048,
      commonjsOptions: { transformMixedEsModules: true },
      cssCodeSplit: false,
      emptyOutDir: true,
      manifest: false,
      minify: debugFlag ? false : 'esbuild',
      modulePreload: { resolveDependencies: (url, deps) => [] },
      outDir: './dist',
      assetsDir: `./${env.IDP_PATH_ASSETS}`,
      rollupOptions: {
        maxParallelFileOps: 256,

        output: {
          amd: { autoId: true },
          assetFileNames: preRenderedAsset,
          format: 'amd',
          generatedCode: {
            arrowFunctions: false,
            preset: 'es5',
          },
        },
      },
      sourcemap: debugFlag,
      target: 'es6',

      write: true,
    },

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
