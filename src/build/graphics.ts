import type { Plugin } from 'vite';

import { baseThumbnails } from '../features/crafting/base-thumbnails.ts';

import sharp from 'sharp';
import crypto from 'node:crypto';
import fsPromises from 'node:fs/promises';
import anoints from '../features/anoints/data/anointments.json' with { type: 'json' };
import sockets from '../features/sockets/data/socket-bases.json' with { type: 'json' };

const thumbnailsId = 'virtual:base-thumbnails';
const moduleId = 'virtual:icon-sheets';
const across = 8;
const count = across ** 2;

function asset(folder: string, bytes: Buffer, extension: string): string {
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);

  return `graphics/${folder}-${hash}.${extension}`;
}

async function sheet(files: string[], size: number): Promise<Buffer> {
  const width = across * size;
  const layers = await Promise.all(files.map(async (file, index) => ({
    input: await sharp('public/' + file).resize(size, size, {
      fit: 'contain',
      background: '#0000',
    }).png().toBuffer(),
    left: index % across * size,
    top: Math.floor(index / across) * size,
  })));

  return sharp({ create: { width, height: width, channels: 4, background: '#0000' } })
    .composite(layers)
    .webp({ quality: 85, effort: 5 })
    .toBuffer();
}

export function graphics(): Plugin {
  const icons: Record<string, [string, number]> = {};
  const jobs: { folder: string, url: string, files?: [string, number][] }[] = [];
  let building = false;

  return {
    name: 'studio-graphics',
    configResolved: (config) => {
      building = config.command === 'build';
    },
    resolveId: (id) => {
      if (id === moduleId || id === thumbnailsId)
        return '\0' + id;
    },
    load: async (id) => {
      if (id === '\0' + thumbnailsId)
        return 'export default ' + JSON.stringify(await baseThumbnails());

      if (id === '\0' + moduleId)
        return 'export default ' + JSON.stringify(icons);
    },
    buildStart: async function buildSheets() {
      if (building === false)
        return;

      const initial = anoints.amulets.find(item => item.name === 'Stellar Amulet') ?? anoints.amulets[0];
      const groups = [
        { folder: 'anoint-icons', size: 108, names: [initial, ...anoints.emotions].map(item => item.icon) },
        { folder: 'anoint-icons', size: 80, names: anoints.passives.map(item => item.icon) },
        { folder: 'anoint-icons', size: 108, names: anoints.amulets.filter(item => item.icon !== initial.icon).map(item => item.icon) },
        { folder: 'base-art', size: 136, names: sockets.flatMap(group => group.bases.map(item => item.icon)) },
        { folder: 'gem-icons', size: 72, names: (await fsPromises.readdir('public/gem-icons')).filter(name => name.endsWith('.webp')).sort() },
      ];

      for (const { folder, size, names } of groups) {
        const paths = [...new Set(names)].map(name => folder + '/' + name);

        for (let start = 0; start < paths.length; start += count) {
          const files = paths.slice(start, start + count);
          const source = await sheet(files, size);
          const section = folder === 'base-art' ? 'extra-sockets' : folder;
          const url = asset(section, source, 'webp');
          this.emitFile({ type: 'asset', fileName: url, source });
          jobs.push({ folder: section, url });
          files.forEach((file, index) => {
            icons[file] = [url, index];
          });
        }
      }
    },
    generateBundle: async function packGraphics() {
      // Pack originals without re-encoding. Byte lengths let the browser restore each original URL.
      const paths = (await fsPromises.readdir('public', { recursive: true }))
        .map(name => name.replaceAll('\\', '/'))
        .filter(name => name.endsWith('.webp') && (name.startsWith('base-art/') || !icons[name]))
        .sort();

      for (const [folder, files] of Map.groupBy(paths, name => name.split('/')[0])) {
        for (let start = 0; start < files.length; start += 32) {
          const names = files.slice(start, start + 32);
          if (names.length === 1) {
            jobs.push({ folder, url: names[0] });
            continue;
          }

          const chunks = await Promise.all(names.map(name => fsPromises.readFile('public/' + name)));
          const source = Buffer.concat(chunks);
          const url = asset(folder, source, 'bin');
          this.emitFile({ type: 'asset', fileName: url, source });
          jobs.push({ folder, url, files: names.map((name, index) => [name, chunks[index].length]) });
        }
      }

      this.emitFile({ type: 'asset', fileName: 'graphics.json', source: JSON.stringify(jobs) });
    },
  };
}
