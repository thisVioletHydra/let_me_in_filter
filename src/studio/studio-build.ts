import type { Plugin } from 'vite';

import childProcess from 'node:child_process';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import util from 'node:util';

const commitId = 'virtual:studio-commit';
const resolvedCommitId = `\0${commitId}`;
const execFile = util.promisify(childProcess.execFile);
const datesId = 'virtual:studio-data-dates';
const resolvedDatesId = `\0${datesId}`;
// The chance preset runs at start-up but only needs prices per base, not the half-megabyte unique snapshot.
const chanceId = '\0virtual:chance-prices';
// Data without its own date field. «Метрики» shows the day the file last changed instead.
const undated = {
  kulemak: 'src/data/kulemak.json',
  affinities: 'src/data/affinity-offers.json',
  jewels: 'src/data/jewel-guide.ts',
};

export function studioBuild(): Plugin {
  let root = '';

  async function lastCommit(): Promise<{ hash: string, date: string } | null> {
    try {
      const { stdout } = await execFile('git', ['log', '-1', '--format=%h %cI'], { cwd: root });
      const [hash = '', date = ''] = stdout.trim().split(' ');

      return { hash, date };
    } catch {
      return null;
    }
  }

  // Needs the full history: a shallow checkout would date every file by the last commit.
  async function dataDates(): Promise<Record<string, string>> {
    const entries = await Promise.all(Object.entries(undated).map(async ([key, file]) => {
      try {
        const { stdout } = await execFile('git', ['log', '-1', '--format=%cI', '--', file], { cwd: root });

        return [key, stdout.trim()] as const;
      } catch {
        return [key, ''] as const;
      }
    }));

    return Object.fromEntries(entries);
  }

  return {
    name: 'let-me-in-studio-build',
    configResolved: (config) => {
      root = config.root;
    },
    resolveId: {
      // Before Vite's own resolver, which would otherwise take the relative JSON path.
      order: 'pre',
      handler: (id, importer) => {
        if (id.endsWith('data/uniques.json') && importer?.endsWith('/studio/chance-preset.ts'))
          return chanceId;

        if (id === datesId)
          return resolvedDatesId;

        if (id === commitId)
          return resolvedCommitId;

        return undefined;
      },
    },
    load: async function load(id) {
      if (id === chanceId) {
        const file = path.join(root, 'src/data/uniques.json');
        this.addWatchFile(file);
        const { items }: { items: { name: string, base: string, price: number | null }[] } = JSON.parse(await fsPromises.readFile(file, 'utf8'));

        return `export const items = ${JSON.stringify(items.map(({ name, base, price }) => ({ name, base, price })))};`;
      }

      if (id === resolvedDatesId)
        return `export default ${JSON.stringify(await dataDates())};`;

      if (id === resolvedCommitId)
        return `export default ${JSON.stringify(await lastCommit())};`;

      return undefined;
    },
  };
}
