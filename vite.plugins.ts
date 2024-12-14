import type { Options } from 'unplugin-auto-import/types';
import type { PluginOption } from 'vite';
import { cwd } from 'node:process';
import AutoImport from 'unplugin-auto-import/vite';
import { normalizePath } from 'vite';
import { ViteAliases } from 'vite-aliases';

export function listPlugins(mode?: string) {
  return [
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
      dts: './@types/auto-imports.d.ts',
      eslintrc: {
        enabled: true,
        filepath: './.eslintrc-auto-import.json',
        globalsPropValue: true,
      },

      include: [/\.[jt]sx?$/, /\.md$/],
      vueTemplate: false,
    } as Options),
  ] as PluginOption[];
}
