import { autoClean } from '../junk.ts';
import test from 'node:test';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test('vacuum removes only old junk and only on the second run', async (context) => {
  const folder = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'junk-'));

  context.after(() => fsPromises.rm(folder, { recursive: true, force: true }));
  const old = new Date(Date.now() - 30 * 86_400_000);
  const files = ['old.log', 'fresh.log', 'market.json', 'shots/a.png', 'desktop/.git', 'desktop/src-tauri/target/lib'];

  for (const file of files) {
    await fsPromises.mkdir(path.dirname(path.join(folder, file)), { recursive: true });
    await fsPromises.writeFile(path.join(folder, file), 'x');
  }

  for (const file of [...files.filter(name => name !== 'fresh.log'), 'shots', 'desktop/src-tauri/target', 'desktop/src-tauri', 'desktop']) {
    await fsPromises.utimes(path.join(folder, file), old, old);
  }

  await autoClean(folder);
  assert.equal((await fsPromises.readdir(folder)).includes('old.log'), true);
  await autoClean(folder, Date.now() + 2 * 86_400_000);
  assert.deepEqual((await fsPromises.readdir(folder)).toSorted(), ['.junk-checked', 'desktop', 'fresh.log', 'market.json']);
});
