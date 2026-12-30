import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fsPromises from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';

test('CI reuses a session, rotates once on 401 and resets on new credentials', async t => {
  const dir = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'ggg-test-'));
  const file = path.join(dir, 'state');
  const env = process.env;
  const exit = process.exitCode;
  process.env = {
    GGG_STATE_FILE: file,
    GGG_STATE_KEY: crypto.randomBytes(32).toString('base64'),
    GGG_REFRESH: 'seed',
  };
  t.after(async () => {
    process.env = env;
    process.exitCode = exit;
    await fsPromises.rm(dir, { recursive: true, force: true });
  });

  let fresh = '# let_me_in_filter\nShow';
  let current = { filter: fresh, version: 'test' };
  let rejected = false;
  let reads = 0;
  const keys = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const { hostname, pathname } = new URL(url);
    if (hostname === 'thisviolethydra.github.io') return new Response(fresh);

    if (hostname === 'api.github.com') return Response.json({ workflow_runs: [{ head_sha: '1234567', head_commit: { timestamp: Date.now() } }] });

    assert.equal(hostname, 'pathofexile2.com');
    if (pathname === '/oauth/token') {
      keys.push(options.body.get('refresh_token'));

      if (keys.at(-1) === 'revoked') return new Response('', { status: 401 });

      return Response.json({ refresh_token: 'rotated-' + keys.length, access_token: 'access-' + keys.length, expires_in: 3600 });
    }

    if (options.method === 'POST') current = JSON.parse(options.body);
    else reads++;

    if (rejected && options.headers.authorization === 'DPoP access-1') return new Response('', { status: 401 });

    return Response.json(current);
  });

  async function run() {
    await import('./ggg-upload.mjs?' + crypto.randomUUID());
    assert.equal(process.exitCode, exit);
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(process.env.GGG_STATE_KEY, 'base64'), iv);
  const data = cipher.update('legacy', 'utf8', 'base64') + cipher.final('base64');
  await fsPromises.writeFile(file, JSON.stringify({
    seed: crypto.createHash('sha256').update('seed').digest('hex'),
    tag: cipher.getAuthTag().toString('base64'),
    iv: iv.toString('base64'),
    data,
  }));
  await run();
  await run();
  assert.equal(reads, 2);
  fresh += '\nHide';
  await run();
  assert.equal(current.filter, fresh);
  assert.deepEqual(keys, ['legacy']);
  rejected = true;
  fresh += '\nShow';
  await run();
  assert.deepEqual(keys, ['legacy', 'rotated-1']);
  assert.doesNotMatch(await fsPromises.readFile(file, 'utf8'), /rotated-|access-/u);
  process.env.GGG_REFRESH = 'replacement';
  await run();
  assert.deepEqual(keys, ['legacy', 'rotated-1', 'replacement']);

  const before = await fsPromises.readFile(file, 'utf8');
  const errors = t.mock.method(console, 'error', () => {});
  process.env.GGG_REFRESH = 'revoked';
  await import('./ggg-upload.mjs?revoked');
  assert.equal(process.exitCode, 1);
  assert.match(errors.mock.calls[0].arguments[0], /401/u);
  assert.equal(await fsPromises.readFile(file, 'utf8'), before);
});
