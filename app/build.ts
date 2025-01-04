import process from 'node:process';
import { build } from 'esbuild';

build({
  entryPoints: ['./src/main.ts'], // Укажите путь к вашему основному TypeScript файлу
  outdir: './dist', // Папка для выходных файлов
  bundle: true,
  platform: 'node',
  target: 'esnext',
  format: 'cjs',
  sourcemap: true,
  minify: false,
  logLevel: 'info',
}).catch(() => process.exit(1));
