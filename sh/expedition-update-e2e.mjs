// The whole update path on a CI machine, with a throwaway key and a local server:
// an installed older build finds a newer one, downloads it, installs it and restarts.
// EXPEDITION_UPDATE_NOW stands in for the «Обновить» button.
import childProcess from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const windows = process.platform === 'win32';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'update-'));
const bundle = 'src-tauri/target/release/bundle';
const run = (command, env = {}) => childProcess.execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } });
const read = command => childProcess.execSync(command, { encoding: 'utf8' }).trim();

run(`pnpm tauri signer generate --ci -p "" -w "${work}/key"`);
const key = fs.readFileSync(`${work}/key`, 'utf8');
const pubkey = fs.readFileSync(`${work}/key.pub`, 'utf8').trim();

function build(version) {
  fs.writeFileSync('e2e.conf.json', JSON.stringify({
    version,
    bundle: { createUpdaterArtifacts: true },
    plugins: { updater: { pubkey, endpoints: ['http://127.0.0.1:8123/latest.json'], dangerousInsecureTransportProtocol: true } },
  }));
  fs.rmSync(bundle, { recursive: true, force: true });
  run(`pnpm tauri build --config e2e.conf.json ${windows ? '' : '--bundles app'}`, { TAURI_SIGNING_PRIVATE_KEY: key, TAURI_SIGNING_PRIVATE_KEY_PASSWORD: '' });
  const folder = `${bundle}/${windows ? 'nsis' : 'macos'}`;
  const name = fs.readdirSync(folder).find(file => file.endsWith(windows ? '-setup.exe' : '.app.tar.gz'));
  const target = path.join(work, `${version}${windows ? '.exe' : '.tar.gz'}`);
  fs.copyFileSync(`${folder}/${name}`, target);
  return { target, signature: fs.readFileSync(`${folder}/${name}.sig`, 'utf8') };
}

const old = build('9.0.1');
let app;
if (windows) {
  run(`"${old.target}" /S`);
  app = path.join(process.env.LOCALAPPDATA, 'Экспедиция', 'expedition.exe');
} else {
  run(`tar -xzf "${old.target}" -C "${work}"`);
  app = path.join(work, 'Экспедиция.app', 'Contents', 'MacOS', 'expedition');
}
const fresh = build('9.0.2');

const version = () => windows
  ? read(`powershell -NoProfile -Command "(Get-Item -LiteralPath (Join-Path $env:LOCALAPPDATA ((Get-ChildItem $env:LOCALAPPDATA -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'expedition.exe') } | Select-Object -First 1).Name + '\\expedition.exe'))).VersionInfo.ProductVersion"`)
  : read(`/usr/libexec/PlistBuddy -c "Print CFBundleShortVersionString" "${path.join(work, 'Экспедиция.app', 'Contents', 'Info.plist')}"`);
const running = () => {
  try {
    return read(windows ? 'tasklist /FI "IMAGENAME eq expedition.exe" /NH' : 'pgrep -x expedition').includes(windows ? 'expedition.exe' : '');
  } catch {
    return false;
  }
};

let asked = 0;
const server = http.createServer((request, response) => {
  if (request.url === '/package') {
    response.setHeader('content-length', fs.statSync(fresh.target).size);
    fs.createReadStream(fresh.target).pipe(response);
    return;
  }
  asked += 1;
  const release = { signature: fresh.signature, url: 'http://127.0.0.1:8123/package' };
  response.end(JSON.stringify({ version: '9.0.2', platforms: { 'windows-x86_64': release, 'darwin-aarch64': release } }));
}).listen(8123);

console.log(`installed ${version()}`);
childProcess.spawn(app, [], { detached: true, stdio: 'ignore', env: { ...process.env, EXPEDITION_UPDATE_NOW: '1' } }).unref();

const until = Date.now() + 120_000;
let passed = false;
while (Date.now() < until && !passed) {
  await new Promise(resolve => setTimeout(resolve, 3000));
  // The second request comes from the new build that started by itself.
  passed = asked >= 2 && version().startsWith('9.0.2') && running();
}
console.log(`version now ${version()}, running: ${running()}, checks: ${asked}`);
run(windows ? 'taskkill /F /IM expedition.exe || exit 0' : 'pkill -x expedition || true');
server.close();
fs.rmSync('e2e.conf.json', { force: true });
if (!passed)
  throw new Error('The update did not install and restart');
console.log('update e2e passed');
