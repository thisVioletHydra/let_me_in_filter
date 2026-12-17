import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { validateFilter } from '#filter/validate';
import { readMarket } from '#market/snapshot';

const limit = 1_000_000;
const gameFile = path.resolve(process.env.LOOT_STUDIO_FILE ?? path.join(
  os.homedir(),
  'Documents',
  'My Games',
  'Path of Exile 2',
  'let_me_in.filter',
));
const generatedFile = path.resolve('generated/let_me_in.filter');
const baseline = path.resolve('itemFilter/originFilter.filter');
const snapshotFile = path.resolve('generated/market.json');

function digest(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

async function readOptional(file: string): Promise<string | undefined> {
  try {
    return await fs.readFile(file, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
      return undefined;
    throw error;
  }
}

function respond(response: ServerResponse, status: number, body: object): void {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function body(request: IncomingMessage): Promise<unknown> {
  let data = '';
  request.setEncoding('utf8');
  for await (const chunk of request) {
    if (typeof chunk !== 'string')
      throw new Error('Не удалось прочитать фильтр.');
    data += chunk;
    if (data.length > limit)
      throw new Error('Размер фильтра превышает лимит.');
  }

  return JSON.parse(data) as unknown;
}

export function studioLocal(): Plugin {
  let saving = false;

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    try {
      const host = request.headers.host ?? '';
      if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/u.test(host)) {
        respond(response, 403, { error: 'Редактор работает на loopback.' });

        return;
      }

      if (request.method === 'GET') {
        const [current, snapshot] = await Promise.all([readOptional(gameFile), readOptional(snapshotFile)]);
        const source = current ?? await readOptional(generatedFile) ?? await fs.readFile(baseline, 'utf8');
        const market = snapshot === undefined ? null : readMarket(JSON.parse(snapshot));
        respond(response, 200, { source, market, revision: current === undefined ? null : digest(current), file: gameFile });

        return;
      }

      if (request.method !== 'PUT' || request.headers.origin !== `http://${host}`
        || request.headers['content-type'] !== 'application/json') {
        respond(response, 403, { error: 'Сохранение доступно из открытого локального редактора.' });

        return;
      }

      const input = await body(request);
      if (typeof input !== 'object' || input === null || !('source' in input) || typeof input.source !== 'string'
        || !('revision' in input) || (input.revision !== null && typeof input.revision !== 'string')) {
        respond(response, 400, { error: 'Неверный формат фильтра.' });

        return;
      }
      const problem = validateFilter(input.source);
      if (problem !== undefined) {
        respond(response, 400, { error: problem });

        return;
      }
      if (saving) {
        respond(response, 409, { error: 'Файл уже сохраняется. Повтори попытку.' });

        return;
      }

      saving = true;
      const temporary = `${gameFile}.${randomUUID()}.tmp`;
      try {
        const current = await readOptional(gameFile);
        const revision = current === undefined ? null : digest(current);
        if (revision !== input.revision) {
          respond(response, 409, { error: 'Файл изменился на диске. Экспортируй черновик и перечитай файл.' });

          return;
        }
        await fs.mkdir(path.dirname(gameFile), { recursive: true });
        await fs.writeFile(temporary, input.source, { flag: 'wx' });
        if (current !== undefined)
          await fs.copyFile(gameFile, `${gameFile}.bak`);
        await fs.rename(temporary, gameFile);
        respond(response, 200, { revision: digest(input.source) });
      } finally {
        saving = false;
        await fs.rm(temporary, { force: true });
      }
    } catch (error) {
      if (!response.headersSent)
        respond(response, 500, { error: error instanceof Error ? error.message : 'Ошибка чтения или записи.' });
    }
  }

  return {
    name: 'let-me-in-studio-local',
    configureServer(server) {
      server.middlewares.use('/api/local-filter', (request, response) => {
        void handle(request, response);
      });
    },
  };
}
