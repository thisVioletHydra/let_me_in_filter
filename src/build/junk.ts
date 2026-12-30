import fsPromises from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import util from 'node:util';

// The vacuum for generated/: scratch files, logs and screenshots that nothing else removes.
// Git worktrees and clones (with their Rust caches) are only reported, never deleted.
const keepDays = 7;
const dayMs = 86_400_000;
// The local editor and the filter generator read these two.
const keepNames = new Set(['let_me_in.filter', 'market.json']);
const stampName = '.junk-checked';

interface Entry { name: string; bytes: number; changed: number; checkout: boolean }

async function measure(target: string): Promise<Omit<Entry, 'name'>> {
  const stat = await fsPromises.lstat(target);
  const result = { bytes: stat.size, changed: stat.mtimeMs, checkout: false };

  if (!stat.isDirectory()) {
    return result;
  }

  for (const name of await fsPromises.readdir(target)) {
    const child = await measure(path.join(target, name));

    result.bytes += child.bytes;
    result.changed = Math.max(result.changed, child.changed);
    result.checkout ||= name === '.git' || child.checkout;
  }

  return result;
}

export async function scanJunk(folder: string, now = Date.now()) {
  const names = await fsPromises.readdir(folder).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  });
  const entries: Entry[] = [];

  for (const name of names) {
    if (name !== stampName) {
      entries.push({ name, ...await measure(path.join(folder, name)) });
    }
  }

  return {
    junk: entries.filter(entry => !entry.checkout && !keepNames.has(entry.name) && now - entry.changed > keepDays * dayMs),
    checkouts: entries.filter(entry => entry.checkout),
  };
}

export async function removeJunk(folder: string, junk: Entry[]) {
  for (const entry of junk) {
    await fsPromises.rm(path.join(folder, entry.name), { recursive: true, force: true });
  }
}

const size = (entries: { bytes: number }[]) => {
  const bytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);

  return bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} ГБ` : `${(bytes / 1e6).toFixed(1)} МБ`;
};

/** Runs at most once a day. The very first run only announces what it will remove later. */
export async function autoClean(folder = 'generated', now = Date.now()) {
  const stamp = path.join(folder, stampName);
  const last = await fsPromises.stat(stamp).then(stat => stat.mtimeMs, () => null);

  if (last !== null && now - last < dayMs) {
    return;
  }

  await fsPromises.mkdir(folder, { recursive: true });
  await fsPromises.writeFile(stamp, '');
  const { junk } = await scanJunk(folder, now);

  if (junk.length === 0) {
    return;
  }

  if (last === null) {
    console.log(`Пылесос: в ${folder}/ старого мусора ${size(junk)}. Список: pnpm junk. Сам уберу не раньше чем через сутки.`);

    return;
  }

  await removeJunk(folder, junk);
  console.log(`Пылесос: убрал из ${folder}/ старый мусор, ${size(junk)}.`);
}

if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) {
  const { values } = util.parseArgs({ options: { delete: { type: 'boolean', default: false } } });
  const { junk, checkouts } = await scanJunk('generated');

  for (const entry of junk) {
    console.log(`${size([entry]).padStart(10)}  generated/${entry.name}`);
  }

  console.log(`\nМусор старше ${keepDays} дней: ${junk.length} шт., ${size(junk)}.`);

  if (values.delete) {
    await removeJunk('generated', junk);
    console.log('Удалено.');
  } else if (junk.length > 0) {
    console.log('Ничего не удалено. Удалить: pnpm junk --delete');
  }

  if (checkouts.length > 0) {
    console.log('\nРабочие копии Git, пылесос их не трогает:');

    for (const entry of checkouts) {
      console.log(`${size([entry]).padStart(10)}  generated/${entry.name}`);
    }
  }
}
