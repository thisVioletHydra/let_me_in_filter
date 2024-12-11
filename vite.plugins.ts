/* eslint-disable node/prefer-global/process */
import type { Options } from 'unplugin-auto-import/types';
import type { PluginOption } from 'vite';
// import type { PluginConfig } from 'viteConfig/IDPThemeArchiver/types';

import path from 'node:path';
import { cwd } from 'node:process';
import { fileURLToPath } from 'node:url';
import AutoImport from 'unplugin-auto-import/vite';
import { normalizePath } from 'vite';
import { ViteAliases } from 'vite-aliases';
// import { chunkSplitPlugin } from 'vite-plugin-chunk-split';
// import Inspect from 'vite-plugin-inspect';
// import mkcert from 'vite-plugin-mkcert';

// import { getCurrentTime } from './viteConfig/currentTime';
// import { customHtmlPluginBuild, customHtmlPluginServe } from './viteConfig/customHtmlBuilder';
// import { HotBuild } from './viteConfig/hotBuild';
// import { randomHash } from './viteConfig/randomHash';
// import { writeToDisk } from './viteConfig/writeToDiskServer';

const developmentMode = String(process.env.IDP_THEME_DEVMODE).toLocaleUpperCase();
const developmentOS = String(process.env.OS).toLocaleUpperCase();
// const developmentModeFlag = developmentMode === 'ON';
const developmentOSFlag = developmentOS === 'WINDOWS_NT';

export function listPlugins(mode?: string) {
  const isDevelopmentMode = !(mode === 'production');

  /**
   * добавить в .env для разработки
   * IDP_THEME_DEVMODE = "ON"
   *
   * blitz-idp-for-ui
   *
   */
  // const prefix = 'blitz-idp-for-ui';
  // console.log(`\n\n[${getCurrentTime()}]🔥START BUILD 👍\n\n`);
  console.log('❗process.env.OS', process.env.OS);

  const personalOS
    = developmentOSFlag
      ? {
          config: {

            /**
             * имя пользователя
             * пример: dev
             */
            username: process.env.SSH_USERNAME,

            /**
             * ip адрес
             * пример: 127.0.0.1
             */
            host: '127.0.0.1',

            /**
             * порт
             * пример: 22
             */
            port: 22,

            /**
             * путь к закрытому ключу
             * пример: C:\\Users\\userName\\.ssh\\id_ed25519
             */
            privateKeyPath: process.env.SSH_PRIVATE_KEY_PATH,

            /**
             * путь к папке с архивами
             * пример: C:\\Users\\userName\\blitz-idp-for-ui\\blitz-config\\assets\\themes
             */
            path: {
              local: path.dirname(fileURLToPath(import.meta.url)),
              remote: process.env.SSH_PATH_REMOTE,
            },

          },
          devMode: true,
          projectEnv: process.env, //
          sendMode: 'ssh',
        }
      : {
          config: {
            normalize: true, // false | true
            path: process.env.IDP_THEME_PATH,
          },
          devMode: true,
          projectEnv: process.env,
          sendMode: 'local',
        };

  console.log('IDP_THEME_PATH', process.env.IDP_THEME_PATH);

  return [

    /**
     * 🔴 DON'T MOVE ORDER!!!
     */
    // isDevelopmentMode ? mkcert() : undefined,
    // isDevelopmentMode ? Inspect() : undefined,

    ViteAliases({
      adjustDuplicates: false,
      createGlobalAlias: true,
      createLog: true,
      deep: true,
      depth: 1,
      dir: 'src',
      dts: false,
      logPath: './logs/',
      prefix: '~~',
      root: normalizePath(cwd()),
      useAbsolute: false,
      useConfig: true,

      useIndexes: false,
    }),
    AutoImport({
      dirs: ['./src/hooks'],
      dts: './types/auto-imports.d.ts',
      eslintrc: {
        enabled: true,
        filepath: './.eslintrc-auto-import.json',
        globalsPropValue: true,
      },

      include: [/\.[jt]sx?$/, /\.md$/],
      vueTemplate: false,
    } as Options),

    // chunkSplitPlugin({
    //   useEntryName: true,
    //   customSplitting: {
    //     components: [/src\/components/],
    //     polyfills: [/src\/polyfills/],
    //     inline: [/src\/inline/],
    //   },
    //   strategy: 'default',
    // }),

    // HotBuild(),
    // writeToDisk(),

  ] as PluginOption[];
}
