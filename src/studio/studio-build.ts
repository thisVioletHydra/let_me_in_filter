import type { Plugin } from 'vite';

import fsPromises from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import childProcess from 'node:child_process';
import util from 'node:util';

const moduleId = 'virtual:studio-build';
const resolvedId = `\0${moduleId}`;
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
const trees = ['src', 'pages-data'];
const manifestFiles = ['index.html', 'package.json', 'pnpm-lock.yaml', 'vite.config.ts'];

export function studioBuild(): Plugin {
  let root = '';
  let updateVersion = 0;

  async function fingerprint(): Promise<string> {
    const hash = crypto.createHash('sha256');
    const files = [...manifestFiles];

    for (const directory of trees) {
      const entries = await fsPromises.readdir(path.join(root, directory), { recursive: true, withFileTypes: true });

      for (const entry of entries) {
        if (entry.isFile())
          files.push(path.relative(root, path.join(entry.parentPath, entry.name)));
      }
    }

    for (const file of files.sort()) {
      const content = await fsPromises.readFile(path.join(root, file));
      hash.update(file).update('\0').update(content).update('\0');
    }

    return hash.digest('hex').slice(0, 8);
  }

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

      return id === moduleId ? resolvedId : undefined;
    },
    load: async (id) => {
      if (id === resolvedDatesId)
        return `export default ${JSON.stringify(await dataDates())};`;

      if (id === resolvedCommitId)
        return `export default ${JSON.stringify(await lastCommit())};`;

      return id === resolvedId ? `export default ${JSON.stringify(await fingerprint())};` : undefined;
    },
    handleHotUpdate: async ({ file, server }) => {
      const relative = path.relative(root, file).split(path.sep).join('/');
      if (!manifestFiles.includes(relative) && !trees.some((tree) => relative.startsWith(`${tree}/`)))
        return;

      updateVersion += 1;
      const version = updateVersion;
      const hash = await fingerprint();
      if (version !== updateVersion)
        return;

      const fingerprintModule = server.moduleGraph.getModuleById(resolvedId);
      if (fingerprintModule)
        server.moduleGraph.invalidateModule(fingerprintModule);

      server.ws.send({ type: 'custom', event: 'studio:build', data: hash });
    },
  };
}
