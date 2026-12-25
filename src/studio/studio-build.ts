import type { Plugin } from 'vite';

import childProcess from 'node:child_process';
import util from 'node:util';

const commitId = 'virtual:studio-commit';
const resolvedCommitId = `\0${commitId}`;
const execFile = util.promisify(childProcess.execFile);
const datesId = 'virtual:studio-data-dates';
const resolvedDatesId = `\0${datesId}`;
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
    resolveId: (id) => {
      if (id === datesId)
        return resolvedDatesId;

      if (id === commitId)
        return resolvedCommitId;

      return undefined;
    },
    load: async (id) => {
      if (id === resolvedDatesId)
        return `export default ${JSON.stringify(await dataDates())};`;

      if (id === resolvedCommitId)
        return `export default ${JSON.stringify(await lastCommit())};`;

      return undefined;
    },
  };
}
