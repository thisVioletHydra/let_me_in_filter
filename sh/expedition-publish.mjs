// Publish one verified native package; callers serialize this script with the release-assets lock.
import crypto from 'node:crypto';
import childProcess from 'node:child_process';
import fsPromises from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import url from 'node:url';

const base = 'https://github.com/thisVioletHydra/let_me_in_filter/releases/download/expedition-windows';
const tag = 'expedition-windows';
const platforms = {
  'Expedition-setup.exe': 'windows-x86_64',
  'Expedition.app.tar.gz': 'darwin-aarch64',
};
const spki = Buffer.from('302a300506032b6570032100', 'hex');
const versionPattern = /^1\.1\.(?:0|[1-9]\d*)$/u;
function decode(value) {
  return Buffer.from(value.trim(), 'base64');
}

// Tauri uses an outer base64 wrapper around a Minisign public key and signature.
// Verify both file and trusted comment signatures; reject unknown algorithms and key IDs.
export function verifyPackage(bytes, pubkey, signature, version) {
  const publicLines = decode(pubkey).toString('utf8').trim().split(/\r?\n/u);
  const lines = decode(signature).toString('utf8').trim().split(/\r?\n/u);
  const pub = decode(publicLines[1] ?? '');
  const sig = decode(lines[1] ?? '');
  const validEnvelope = publicLines.length === 2 && lines.length === 4;
  const validLengths = pub.length === 42 && sig.length === 74;
  const validKeyId = pub.subarray(0, 2).toString() === 'Ed' && pub.subarray(2, 10).equals(sig.subarray(2, 10));
  const validComment = lines[2]?.startsWith('trusted comment: ') === true;
  const validFormat = validEnvelope && validLengths;
  if (validFormat === false || validKeyId === false || validComment === false)
    throw new Error('Malformed updater signature or wrong public key');

  const algorithm = sig.subarray(0, 2).toString();
  const payload = algorithm === 'ED' ? crypto.createHash('blake2b512').update(bytes).digest() : bytes;
  if (algorithm !== 'ED' && algorithm !== 'Ed')
    throw new Error('Unknown updater signature algorithm');

  const key = crypto.createPublicKey({ key: Buffer.concat([spki, pub.subarray(10)]), format: 'der', type: 'spki' });
  const trusted = lines[2].slice('trusted comment: '.length);
  const comment = Buffer.concat([sig.subarray(10), Buffer.from(trusted)]);
  if (!crypto.verify(null, payload, key, sig.subarray(10)) ||
      !crypto.verify(null, comment, key, decode(lines[3])))
    throw new Error('Updater package signature verification failed');

  const signedVersion = /(?:^|\t)version:([^\t]+)/u.exec(trusted)?.[1];
  if (signedVersion !== undefined && signedVersion !== version)
    throw new Error('Updater package version does not match the release');
}

function versionIndex(version) {
  if (typeof version !== 'string' || versionPattern.test(version) === false)
    throw new Error('Invalid release version');

  return BigInt(version.split('.')[2]);
}

const win = 'windows-x86_64';
const mac = 'darwin-aarch64';
function validateManifest(manifest, platform) {
  if (manifest === undefined)
    return;

  versionIndex(manifest.version);
  const keys = Object.keys(manifest.platforms ?? {});
  const knownPlatforms = keys.length > 0 && keys.every(key => key === win || key === mac);
  const matchesPlatform = platform === undefined || (keys.length === 1 && keys[0] === platform);
  if (knownPlatforms === false || matchesPlatform === false)
    throw new Error('Invalid existing manifest');

  for (const entry of Object.values(manifest.platforms)) {
    const hasSignature = typeof entry.signature === 'string' && entry.signature.trim() !== '';
    const validUrl = typeof entry.url === 'string' && entry.url.startsWith(base + '/');
    const validFilename = validUrl && /^[a-zA-Z0-9._-]+$/u.test(entry.url.slice(base.length + 1));
    if (hasSignature === false || validFilename === false)
      throw new Error('Invalid existing manifest entry');
  }
}

// A single Tauri manifest has one version. It must never mix platform versions.
// Old installs get the last complete pair; new installs get their own feed.
export function planRelease(existing, incoming) {
  const { version, platform, signature, url: assetUrl, commit } = incoming;
  const ordinal = versionIndex(version);
  if (platform !== win && platform !== mac)
    throw new Error('Invalid release platform');

  const name = platform === win ? 'windows' : 'mac';
  const own = { version, platforms: { [platform]: { signature, url: assetUrl } } };
  if (/^[0-9a-f]{40}$/u.test(commit ?? ''))
    own.commit = commit;

  validateManifest(own, platform);
  validateManifest(existing.legacy);
  validateManifest(existing.windows, win);
  validateManifest(existing.mac, mac);
  if (Object.values(existing).some(feed => feed !== undefined && versionIndex(feed.version) > ordinal))
    return existing;

  const next = { ...existing, [name]: existing[name]?.version === version ? existing[name] : own };
  if (next.windows?.version === version && next.mac?.version === version)
    next.legacy = { version, platforms: { ...next.windows.platforms, ...next.mac.platforms } };

  return next;
}

async function publish(file, version, pubkey) {
  const name = path.basename(file);
  const platform = platforms[name];
  if (platform === undefined || !versionPattern.test(version))
    throw new Error('Unknown package or release version');

  const bytes = await fsPromises.readFile(file);
  const signature = await fsPromises.readFile(`${file}.sig`, 'utf8');
  verifyPackage(bytes, pubkey, signature, version);
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const unique = name.replace('Expedition', `Expedition-${version}-${hash}`);
  const gh = (...args) => childProcess.execFileSync('gh', args, { encoding: 'utf8' });
  const work = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'expedition-publish-'));
  try {
    const existing = JSON.parse(gh('release', 'view', tag, '--json', 'assets'));
    const readManifest = async filename => {
      if (!existing.assets.some(asset => asset.name === filename))
        return undefined;

      gh('release', 'download', tag, '--pattern', filename, '--dir', work);

      return JSON.parse(await fsPromises.readFile(path.join(work, filename), 'utf8'));
    };
    const ownName = `latest-${platform}.json`;
    const old = {
      windows: await readManifest('latest-windows-x86_64.json'),
      mac: await readManifest('latest-darwin-aarch64.json'),
      legacy: await readManifest('latest.json'),
    };
    const planned = planRelease(old, { version, platform, signature: signature.trim(), url: `${base}/${unique}`, commit: process.env.GITHUB_SHA });
    if (planned === old) {
      console.log(`Skipping superseded release ${version} ${platform}`);

      return;
    }

    const own = platform === win ? planned.windows : planned.mac;
    const asset = own.platforms[platform];
    const currentAsset = `${base}/${unique}`;
    if (asset.url === currentAsset && existing.assets.some(item => item.name === unique) === false) {
      const immutable = path.join(work, unique);
      await fsPromises.copyFile(file, immutable);
      gh('release', 'upload', tag, immutable);
    }

    const manifestPath = path.join(work, ownName);
    await fsPromises.writeFile(manifestPath, JSON.stringify(own));
    gh('release', 'upload', tag, manifestPath, '--clobber');

    // On the first migration legacy manifests still refer to mutable manual aliases.
    // Keep those aliases intact until the full new pair points to immutable assets.
    const aliases = Object.entries(platforms);
    const legacyUsesStableName = aliases.some(([alias, key]) => old.legacy?.platforms?.[key]?.url === `${base}/${alias}`);
    if (planned.legacy?.version === version) {
      // Both immutable packages must exist and verify before advancing the legacy feed.
      for (const [alias, key] of aliases) {
        const entry = planned.legacy.platforms[key];
        const immutableName = entry.url.slice(base.length + 1);
        const local = path.join(work, immutableName);
        if (immutableName === unique && asset.url === currentAsset) {
          await fsPromises.copyFile(file, local);
        } else {
          gh('release', 'download', tag, '--pattern', immutableName, '--dir', work, '--clobber');
        }

        verifyPackage(await fsPromises.readFile(local), pubkey, entry.signature, version);
        await fsPromises.copyFile(local, path.join(work, alias));
      }

      const latestPath = path.join(work, 'latest.json');
      await fsPromises.writeFile(latestPath, JSON.stringify(planned.legacy));
      gh('release', 'upload', tag, latestPath, '--clobber');

      for (const [alias] of aliases)
        gh('release', 'upload', tag, path.join(work, alias), '--clobber');
    } else if (legacyUsesStableName === false && asset.url === currentAsset) {
      gh('release', 'upload', tag, file, '--clobber');
    }

    console.log(`Published ${version} ${platform}: ${unique}`);
  } finally {
    await fsPromises.rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] !== undefined && import.meta.url === url.pathToFileURL(path.resolve(process.argv[1])).href)
  await publish(process.argv[2], process.env.EXPEDITION_VERSION ?? '', process.env.PUBKEY ?? '');
