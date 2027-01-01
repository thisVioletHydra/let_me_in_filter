// Build settings of one CI release, and the file the installed programs look at.
//   node sh/expedition-release.mjs config   -> ci.conf.json for `tauri build --config`
//   node sh/expedition-release.mjs latest <dir> -> <dir>/latest.json from the built packages
import fsPromises from 'node:fs/promises';
import process from 'node:process';

const version = process.env.EXPEDITION_VERSION;
const [mode, dir] = process.argv.slice(2);

if (mode === 'config') {
  // A production build must be signed; development builds use the base config.
  const pubkey = (process.env.PUBKEY ?? '').trim();
  if (pubkey === '' || (process.env.TAURI_SIGNING_PRIVATE_KEY ?? '').trim() === '')
    throw new Error('Missing production updater signing credentials');

  const base = 'https://github.com/thisVioletHydra/let_me_in_filter/releases/download/expedition-windows';
  await fsPromises.writeFile('ci.conf.json', JSON.stringify({
    version,
    bundle: { createUpdaterArtifacts: true },
    plugins: { updater: { pubkey, endpoints: [`${base}/latest-{{target}}-{{arch}}.json`, `${base}/latest.json`] } },
  }));
} else {
  const base = 'https://github.com/thisVioletHydra/let_me_in_filter/releases/download/expedition-windows';
  const platforms = {};
  for (const [platform, file] of [['windows-x86_64', 'Expedition-setup.exe'], ['darwin-aarch64', 'Expedition.app.tar.gz']]) {
    const signature = await fsPromises.readFile(`${dir}/${file}.sig`, 'utf8').catch(() => '');
    if (signature !== '')
      platforms[platform] = { signature, url: `${base}/${file}` };
  }
  if (Object.keys(platforms).length > 0)
    await fsPromises.writeFile(`${dir}/latest.json`, JSON.stringify({ version, platforms }));
}
