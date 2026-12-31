// `pnpm craft:version`: a changed craft database gets the next revision and today's date. A test fails
// while the files and the stamp disagree.
import crypto from 'node:crypto';
import fsPromises from 'node:fs/promises';

const folder = new URL('data/', import.meta.url);
const stamp = new URL('craft-version.json', folder);

export async function craftHash(): Promise<string> {
  // The evidence-only audit is published separately and never changes simulator behavior.
  const files = (await fsPromises.readdir(folder)).filter(file => file.endsWith('.json') && file !== 'craft-version.json' && file !== 'craft-rule-audit.json').sort();
  const hash = crypto.createHash('sha256');

  for (const file of files)
    // Line endings differ between checkouts and are not a change.
    hash.update(file).update((await fsPromises.readFile(new URL(file, folder), 'utf8')).replaceAll('\r', ''));

  return hash.digest('hex').slice(0, 16);
}

export const readStamp = async () => JSON.parse(await fsPromises.readFile(stamp, 'utf8')) as { revision: number, date: string, hash: string };

if (import.meta.main) {
  const old = await readStamp();
  const hash = await craftHash();
  if (hash === old.hash)
    console.log('craft database unchanged');
  else {
    const next = { revision: old.revision + 1, date: new Date().toISOString().slice(0, 10), hash };
    await fsPromises.writeFile(stamp, `${JSON.stringify(next)}\n`);
    console.log(`craft database revision ${next.revision}, ${next.date}`);
  }
}
