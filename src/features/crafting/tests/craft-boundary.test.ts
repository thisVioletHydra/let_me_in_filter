// The craft stands on its own: its code looks only at itself and its data, everyone else comes through
// its one entry, and its database never changes without a new version.
import { craftHash, readStamp } from '../stamp-craft-data.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import nodeTest from 'node:test';

const imports = async (file: string) => [...(await fsPromises.readFile(file, 'utf8')).matchAll(/(?:from|import\()\s*'([^']+)'/gu)].map(match => match[1]!);
const sources = async (folder: string) => (await fsPromises.readdir(folder, { recursive: true })).filter(file => /\.(?:ts|vue)$/u.test(file)).map(file => path.posix.join(folder, file.replaceAll('\\', '/')));

void nodeTest('the craft imports only itself and its own data', async () => {
  for (const file of await sources('src/features/crafting/sim')) {
    const outside = (await imports(file)).filter(spec => !/^\.\/[a-z-]+\.ts$|^\.\.\/data\/craft-[a-z]+\.json$/u.test(spec));
    assert.deepEqual(outside, [], file);
  }
});

// The second door: the words of item targets, with no database behind them. The mini card is part of
// the app shell, and the entry would drag the whole database into the first load.
const light = 'sim/data.ts';

void nodeTest('screens, sections and tools reach the craft only through its entry', async () => {
  const files = [...await sources('src'), ...await sources('tools')].filter(file => !/\/(?:sim|tests)\/|\/studio-/u.test(file));

  for (const file of files) {
    const deep = (await imports(file)).filter(spec => /(?:crafting\/|^\.\/)sim\//u.test(spec) && !spec.endsWith('sim/index.ts') && !(file === 'src/shared/components/ItemPeek.vue' && spec.endsWith(light)));
    assert.deepEqual(deep, [], file);
  }
});

void nodeTest('a changed craft database has a new version: run `pnpm craft:version`', async () => {
  assert.equal(await craftHash(), (await readStamp()).hash);
});
