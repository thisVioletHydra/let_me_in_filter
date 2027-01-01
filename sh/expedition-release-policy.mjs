import childProcess from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import url from 'node:url';

// Only known recognition/market/presentation changes may skip the expensive installer roundtrip.
// Unknown inputs and changes to updater, glue, packaging, dependencies or CI fail closed.
const routine = new Set([
  'src-tauri/src/runes.rs',
  'src-tauri/src/rune_catalog.rs',
  'src-tauri/src/runes.json',
  'src-tauri/src/runes.bin',
  'src-tauri/src/expedition.rs',
  'src-tauri/src/pricing.rs',
  'src-tauri/src/platform.rs',
  'src-tauri/src/platform.swift',
  'src-tauri/src/platform_windows.rs',
  'src-tauri/src/frame.rs',
  'src-tauri/src/names.ru.json',
  'src/desktop/Overlay.vue',
  'pages-data/expedition-runes.json',
  'pages-data/expedition-gems.json',
]);
export function needsFullUpdaterTest(event, changedPaths) {
  return event !== 'push' || Array.isArray(changedPaths) === false || changedPaths.length === 0 ||
    changedPaths.some(file => routine.has(file) === false);
}

if (process.argv[1] !== undefined && import.meta.url === url.pathToFileURL(path.resolve(process.argv[1])).href) {
  const before = process.argv[2] ?? '';
  let changed;
  if (/^[a-f0-9]{40}$/u.test(before)) {
    try {
      changed = childProcess.execFileSync('git', ['diff', '--name-only', '-z', before, 'HEAD'], { encoding: 'utf8' }).split('\0').filter(Boolean);
    } catch { /* Unavailable previous commit requires full verification. */ }
  }
  console.log(process.env.FORCE_FULL === 'true' || needsFullUpdaterTest(process.env.GITHUB_EVENT_NAME, changed) ? 'true' : 'false');
}
