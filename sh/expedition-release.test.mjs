import { needsFullUpdaterTest } from './expedition-release-policy.mjs';
import { planRelease, verifyPackage } from './expedition-publish.mjs';

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';

test('ordinary patches skip duplicate install, but updater changes and missing baseline fail closed', () => {
  for (const file of ['src-tauri/src/runes.rs', 'src-tauri/src/pricing.rs', 'src/desktop/Overlay.vue'])
    assert.equal(needsFullUpdaterTest('push', [file]), false);

  for (const file of ['src-tauri/src/update.rs', 'src-tauri/tauri.windows.conf.json', 'src-tauri/Cargo.lock', 'sh/expedition-publish.mjs', '.github/workflows/expedition-windows.yml'])
    assert.equal(needsFullUpdaterTest('push', [file]), true);

  assert.equal(needsFullUpdaterTest('workflow_dispatch', ['src-tauri/src/runes.rs']), true);
  assert.equal(needsFullUpdaterTest('push', undefined), true);
});

const win = 'windows-x86_64';
const mac = 'darwin-aarch64';
const asset = (platform, version) => ({
  signature: platform + version,
  url: 'https://github.com/thisVioletHydra/let_me_in_filter/releases/download/expedition-windows/Expedition-' + platform + '-' + version,
});

test('platform feeds advance independently; legacy stays complete; stale pushes cannot downgrade', () => {
  const start = {};
  const w = planRelease(start, { platform: win, version: '1.1.31', ...asset(win, '1.1.31') });
  assert.equal(w.legacy, undefined);
  const pair = planRelease(w, { platform: mac, version: '1.1.31', ...asset(mac, '1.1.31') });
  assert.equal(pair.legacy.version, '1.1.31');
  const newer = planRelease(pair, { platform: mac, version: '1.1.32', ...asset(mac, '1.1.32') });
  assert.equal(newer.legacy.version, '1.1.31');
  assert.equal(newer.mac.version, '1.1.32');
  assert.equal(newer.windows.version, '1.1.31');
  assert.equal(planRelease(newer, { platform: win, version: '1.1.31', ...asset(win, '1.1.31') }), newer);
  const completed = planRelease(newer, { platform: win, version: '1.1.32', ...asset(win, '1.1.32') });
  assert.equal(completed.legacy.version, '1.1.32');
  assert.deepEqual(Object.keys(completed.legacy.platforms).sort(), [mac, win]);
});

test('publisher validates both package and trusted-comment signature', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const keyId = Buffer.from('0102030405060708', 'hex');
  const pub = Buffer.concat([Buffer.from('Ed'), keyId, publicKey.export({ format: 'der', type: 'spki' }).subarray(-32)]);
  const bytes = Buffer.from('Expedition native package fixture');
  const comment = 'timestamp:1\tversion:1.1.32';
  const sig = crypto.sign(null, crypto.createHash('blake2b512').update(bytes).digest(), privateKey);
  const signed = Buffer.concat([Buffer.from('ED'), keyId, sig]);
  const commentSignature = crypto.sign(null, Buffer.concat([sig, Buffer.from(comment)]), privateKey);
  const pubkey = Buffer.from('untrusted comment: test\n' + pub.toString('base64')).toString('base64');
  const wrap = trusted => Buffer.from('untrusted comment: signature\n' + signed.toString('base64') + '\ntrusted comment: ' + trusted + '\n' + commentSignature.toString('base64')).toString('base64');
  assert.doesNotThrow(() => verifyPackage(bytes, pubkey, wrap(comment), '1.1.32'));
  assert.throws(() => verifyPackage(Buffer.from('tampered'), pubkey, wrap(comment), '1.1.32'), /signature/u);
  assert.throws(() => verifyPackage(bytes, pubkey, wrap(comment + 'x'), '1.1.32'), /signature/u);
  assert.throws(() => verifyPackage(bytes, pubkey, wrap(comment), '1.1.31'), /version/u);
});
