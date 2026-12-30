#!/usr/bin/env node
// Заливает опубликованный фильтр в аккаунт владельца на pathofexile2.com без браузера.
// Штатно запускается из .github/workflows/ggg.yml. Локально (macOS) ключ лежит в Связке ключей: `node ggg-upload.mjs login`.
// Заменить ключ для CI одной командой: `node sh/ggg-upload.mjs push`.
// Использует внутреннее API сайта GGG: оно не документировано и может измениться без предупреждения.
import { keyExpiry, readState, writeState } from './ggg-state.mjs';

import childProcess from 'node:child_process';
import process from 'node:process';

const origin = 'https://pathofexile2.com';
const filterUrl = `${origin}/internal-api/item-filters/3r6EYvIX`;
const published = 'https://thisviolethydra.github.io/let_me_in_filter/let_me_in.filter';
const runs = 'https://api.github.com/repos/thisVioletHydra/let_me_in_filter/actions/workflows/static.yml/runs?status=success&per_page=1';
const service = 'poe2-ggg-refresh';
const cookieService = 'poe2-ggg-cookie';
const sessionService = 'poe2-ggg-session';
const agent = 'let-me-in-filter-upload';
const repository = 'thisVioletHydra/let_me_in_filter';
// В CI вместо Связки ключей: ключи из секретов, а новый ключ после продления — в зашифрованном файле.
const stateFile = process.env.GGG_STATE_FILE;
const seedNames = new Map([[service, 'GGG_REFRESH'], [cookieService, 'GGG_COOKIE']]);

let state = {};

async function readKey(name = service) {
  if (stateFile) return (name === service && state.refresh) || (process.env[seedNames.get(name)] ?? '');

  let key = '';
  try {
    for (let part = 0; part < 8; part += 1) {
      key += childProcess.execFileSync('security', ['find-generic-password', '-s', name, '-a', String(part), '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    }
  } catch {
  }

  return key;
}

// Значение идёт через stdin, чтобы не светиться в списке процессов; длинный ключ режется на части.
function checkKey(key) {
  if (typeof key !== 'string' || !/^[\w.~+/=-]+$/.test(key)) throw new Error('Это не похоже на ключ: в нём пробелы или кавычки.');
}

async function saveKey(key, name = service) {
  checkKey(key);

  if (stateFile) {
    state.refresh = key;

    return writeState(stateFile, state);
  }

  const parts = key.match(/.{1,1000}/g);
  const commands = parts.map((value, part) => `add-generic-password -U -s ${name} -a ${part} -w "${value}"`);

  for (let part = parts.length; part < 8; part += 1) {
    try {
      childProcess.execFileSync('security', ['delete-generic-password', '-s', name, '-a', String(part)], { stdio: 'ignore' });
    } catch {
    }
  }

  childProcess.execFileSync('security', ['-i'], { input: `${commands.join('\n')}\n`, stdio: ['pipe', 'ignore', 'inherit'] });
  if (await readKey(name) !== key) throw new Error('Ключ не сохранился в Связке ключей.');
}

// Обычный ввод Терминала обрезает строку на 1024 символах, поэтому читаем посимвольно и без эха.
function askKey(label = '__POEREFRESH') {
  return new Promise((resolve, reject) => {
    let value = '';
    process.stdout.write(`Вставь значение ${label} (не отобразится) и нажми Enter: `);
    process.stdin.setRawMode(true);
    process.stdin.setEncoding('utf8');
    const read = (chunk) => {
      for (const char of chunk) {
        if (char === '\u0003') return process.exit(130);

        if (char === '\r' || char === '\n') {
          process.stdin.setRawMode(false);
          process.stdin.off('data', read);
          process.stdin.pause();
          process.stdout.write('\n');

          return value ? resolve(value.trim().replace(/^"|"$/g, '')) : reject(new Error('Пусто.'));
        }

        value += char;
      }
    };
    process.stdin.on('data', read);
    // Второй вопрос задаётся после pause(), без resume() ввод не придёт.
    process.stdin.resume();
  });
}

async function request(url, options = {}) {
  // Куку входа получает только сам сайт GGG. Куки Cloudflare скрипт не берёт.
  const session = url.startsWith(`${origin}/`) ? await readKey(cookieService) : '';
  const cookie = session ? { cookie: `POESESSID=${session}` } : {};
  const response = await fetch(url, { ...options, headers: { 'user-agent': agent, ...cookie, ...options.headers }, signal: AbortSignal.timeout(60_000) });
  const text = await response.text();
  if (response.headers.has('cf-mitigated') || /<title>Just a moment/i.test(text)) {
    throw new Error(`Cloudflare не пускает скрипт (HTTP ${response.status}). Обходить не будем: заливай через браузер.`);
  }

  return { response, text };
}

// Ответ сервера показываем, но всё похожее на ключ вырезаем.
const redact = (text) => text.replace(/[\w.~+/=-]{40,}/g, '…').replace(/\s+/g, ' ').slice(0, 300);

async function refresh() {
  const key = await readKey();
  if (key === '') throw new Error('Ключа нет. Сначала: node ggg-upload.mjs login');

  const { response, text } = await request(`${origin}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: 'internal', grant_type: 'internal:refresh', refresh_token: key }),
  });
  if (!response.ok) {
    if (response.status === 401) {
      const source = state.refresh ? 'сохранённый сеанс' : 'исходный секрет';

      throw new Error(`GGG отклонил продление (401, ${source}, срок ${keyExpiry(key)}). Нужен повторный вход через node sh/ggg-upload.mjs push.`);
    }

    throw new Error(`GGG не продлил вход: HTTP ${response.status}`);
  }

  let session;
  try {
    session = JSON.parse(text);
  } catch {
    // Текст ошибки разбора цитирует ответ, а в нём могут быть ключи: в лог он не идёт.
    throw new Error('GGG ответил на продление не JSON.');
  }

  // Новый ключ сохраняем сразу: старый после продления может больше не работать.
  const seconds = Number(session.expires_in);
  const expires = Number.isFinite(seconds) && seconds > 60 ? Date.now() + seconds * 1000 : 0;
  state = { access: expires ? session.access_token : undefined, expires };
  await saveKey(session.refresh_token);
  checkKey(session.access_token);
  console.log(`Ключ продлён, действует до: ${keyExpiry(session.refresh_token)}.`);

  return session.access_token;
}

async function json(url, options) {
  const { response, text } = await request(url, options);
  if (!response.ok) throw new Error(`${new URL(url).pathname}: HTTP ${response.status} ${redact(text)}`);

  return { status: response.status, body: JSON.parse(text) };
}

async function siteVersion() {
  // Без токена у общих адресов GitHub Actions быстро кончается лимит API.
  const token = process.env.GITHUB_TOKEN;
  const [run] = (await json(runs, token ? { headers: { authorization: `Bearer ${token}` } } : {})).body.workflow_runs;
  const date = new Date(run.head_commit.timestamp);
  const pad = (value) => String(value).padStart(2, '0');

  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}-${run.head_sha.slice(0, 7)}`;
}

// Первая строка и время снимка рынка меняются без изменений в самих правилах.
const rules = (text) => text.replaceAll('\r', '').split('\n').slice(1).filter((line) => !line.startsWith('# League')).join('\n').trim();

async function upload(accessToken = refresh) {
  const { response, text: fresh } = await request(`${published}?x=${Date.now()}`);
  if (!response.ok || !fresh.startsWith('# let_me_in_filter')) throw new Error('Не удалось скачать фильтр с нашего сайта.');

  const force = ['login', 'cookie', 'force', 'all'].includes(process.argv[2]);
  const version = await siteVersion();
  const reuse = state.access && state.expires > Date.now() + 60_000;
  const headers = { authorization: `DPoP ${reuse ? state.access : await accessToken()}`, accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' };
  let result = await request(filterUrl, { headers });
  if (reuse && result.response.status === 401) {
    headers.authorization = `DPoP ${await accessToken()}`;
    result = await request(filterUrl, { headers });
  }

  if (!result.response.ok) throw new Error(`Чтение фильтра GGG: HTTP ${result.response.status}`);

  const current = JSON.parse(result.text);
  if (!force && rules(current.filter) === rules(fresh)) {
    console.log(`Фильтр на GGG уже свежий (${current.version}).`);

    return;
  }

  const { status } = await json(filterUrl, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ filter_name: current.filter_name, description: current.description, filter: fresh, realm: current.realm, version, public: current.public, type: current.type, should_validate: true }),
  });
  // Ответ 200 ещё ничего не значит: перечитываем фильтр.
  const saved = (await json(filterUrl, { headers })).body;
  const sameRules = rules(saved.filter) === rules(fresh);
  if (saved.version !== version || !sameRules) {
    throw new Error(`GGG ответил ${status}, но фильтр не обновился: версия ${saved.version} вместо ${version}, правила ${sameRules ? 'совпадают' : 'отличаются'}.`);
  }

  console.log(`Обновлено: версия ${version}. ${origin}/item-filter/3r6EYvIX`);
}

// Новый ключ для CI: из скрытого ввода сразу в секрет окружения и запуск заливки. Значение идёт в gh через stdin.
async function pushKey() {
  const gh = (args, options) => childProcess.execFileSync('gh', args, { stdio: 'inherit', ...options });
  try {
    gh(['auth', 'status'], { stdio: 'ignore' });
  } catch {
    throw new Error('Нужен GitHub CLI со входом: brew install gh && gh auth login');
  }

  const key = await askKey();
  checkKey(key);
  console.log(`Ключ действует до: ${keyExpiry(key)}.`);
  gh(['secret', 'set', 'GGG_REFRESH', '--env', 'ggg', '--repo', repository], { input: key, stdio: ['pipe', 'inherit', 'inherit'] });
  gh(['workflow', 'run', 'ggg.yml', '--repo', repository, '--ref', 'main']);
  console.log(`Заливка запущена: https://github.com/${repository}/actions/workflows/ggg.yml`);
}

// Сверка сохранённого ключа с тем, что в браузере: только длина и срок, без значения.
async function describeKey() {
  const key = await readKey();
  console.log(`Длина: ${key.length}, частей через точку: ${key.split('.').length}, действует до: ${keyExpiry(key)}`);
}

// Две отдельные пробы: запись с готовым __POESESSION без продления и само продление с кукой входа.
async function probe() {
  await saveKey(await askKey('__POESESSION'), sessionService);
  const cookie = (await askKey('куки POESESSID (нет такой строки, введи -)')).replace(/^POESESSID=/, '');
  if (cookie !== '-') await saveKey(cookie, cookieService);

  const steps = [
    ['Проба 1, запись фильтра с __POESESSION', () => upload(() => readKey(sessionService))],
    ['Проба 2, продление входа', async () => {
      await refresh();
      console.log('Ключ продлён.');
    }],
  ];

  for (const [title, step] of steps) {
    console.log(`${title}:`);
    try {
      await step();
    } catch (error) {
      console.log(error.message);
      process.exitCode = 1;
    }
  }
}

try {
  if (stateFile) state = await readState(stateFile);
  if (process.argv[2] === 'login') {
    await saveKey(await askKey());
    console.log('Ключ сохранён в Связке ключей.');
  }
  if (process.argv[2] === 'cookie') await saveKey((await askKey('куки POESESSID')).replace(/^POESESSID=/, ''), cookieService);
  if (process.argv[2] === 'push') await pushKey();
  else if (process.argv[2] === 'check') await describeKey();
  else if (process.argv[2] === 'all') await probe();
  else await upload();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
