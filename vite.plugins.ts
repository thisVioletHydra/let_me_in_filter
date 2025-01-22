import type { Options } from 'unplugin-auto-import/types';
import type { PluginOption } from 'vite';
import process from 'node:process';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { normalizePath } from 'vite';
import { ViteAliases } from 'vite-aliases';

export function listPlugins(mode?: string) {
  return [

    Components({
      dts: true, // enabled by default if `typescript` is installed
    }),
    ViteAliases({
      adjustDuplicates: false,
      createGlobalAlias: true,
      createLog: true,
      deep: true,
      depth: 1,
      dir: normalizePath(process.cwd()),
      dts: true,
      logPath: './logs/',
      prefix: '~~',
      root: normalizePath(process.cwd()),
      useAbsolute: false,
      useConfig: true,

      useIndexes: false,
    }),
    AutoImport({
      dirs: ['./src/hooks', normalizePath(process.cwd())],
      dts: './@types/auto-imports.d.ts',
      eslintrc: {
        enabled: true,
        filepath: './.eslintrc-auto-import.json',
        globalsPropValue: true,
      },

      include: [/\.[jt]sx?$/, /\.md$/, /\.vue$/, /\.vue\?vue/],
      vueTemplate: true,
    } as Options),
    vue(),
    tailwindcss(),
  ] as PluginOption[];
}
