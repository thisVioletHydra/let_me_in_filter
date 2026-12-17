import type { Plugin } from 'vite';

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const moduleId = 'virtual:studio-build';
const resolvedId = `\0${moduleId}`;
const trees = ['src', 'itemFilter', 'market', 'studio', 'download/currency', 'pages-data'];
const manifestFiles = ['index.html', 'package.json', 'pnpm-lock.yaml', 'vite.config.ts'];

export function studioBuild(): Plugin {
  let root = '';

  function fingerprint(): string {
    const hash = createHash('sha256');
    const files = [...manifestFiles];
    for (const directory of trees) {
      const entries = fs.readdirSync(path.join(root, directory), { recursive: true, withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile())
          files.push(path.relative(root, path.join(entry.parentPath, entry.name)));
      }
    }
    for (const file of files.sort()) {
      hash.update(file).update('\0').update(fs.readFileSync(path.join(root, file), { encoding: undefined })).update('\0');
    }

    return hash.digest('hex').slice(0, 8);
  }

  return {
    name: 'let-me-in-studio-build',
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return id === moduleId ? resolvedId : undefined;
    },
    load(id) {
      return id === resolvedId ? `export default ${JSON.stringify(fingerprint())};` : undefined;
    },
    handleHotUpdate({ file, server }) {
      const relative = path.relative(root, file).split(path.sep).join('/');
      if (!manifestFiles.includes(relative) && !trees.some((tree) => relative.startsWith(`${tree}/`)))
        return;
      const module = server.moduleGraph.getModuleById(resolvedId);
      if (module)
        server.moduleGraph.invalidateModule(module);
      server.ws.send({ type: 'custom', event: 'studio:build', data: fingerprint() });
    },
  };
}
