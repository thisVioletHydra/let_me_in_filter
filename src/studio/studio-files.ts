import type { Market } from '#market/snapshot';

import { readMarket } from '#market/snapshot';

type LocalFilter = {
  source: string,
  file: string,
  revision: string | null,
  market: unknown,
};

const localFilterEndpoint = '/api/local-filter';

export async function readLocalFilter(): Promise<LocalFilter | undefined> {
  const response = await fetch(localFilterEndpoint, { cache: 'no-store' });
  if (response.headers.get('content-type')?.includes('application/json') !== true)
    return undefined;

  const { source, file, revision, market } = await readResponse(response);
  const validRevision = revision === null || typeof revision === 'string';
  if (typeof source !== 'string' || typeof file !== 'string' || validRevision === false)
    throw new Error('Файл редактора не распознан.');

  return { source, file, revision, market };
}

export async function writeLocalFilter(payload: { source: string, revision: string | null }): Promise<string> {
  const { revision } = await readResponse(await fetch(localFilterEndpoint, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }));
  if (typeof revision !== 'string')
    throw new Error('Проверь запись файла на диске.');

  return revision;
}

type PublishedFilter = { source: string, market: Market };

export async function readPublishedFilter(): Promise<PublishedFilter> {
  const base = import.meta.env.BASE_URL;
  const [filterResponse, marketResponse] = await Promise.all([
    // Pages caches files for minutes; revalidate so a fresh deploy shows up on the next load.
    fetch(`${base}let_me_in.filter`, { cache: 'no-cache' }),
    fetch(`${base}market.json`, { cache: 'no-cache' }),
  ]);
  if (filterResponse.ok === false || marketResponse.ok === false)
    throw new Error('Не удалось загрузить опубликованный фильтр и цены.');

  const [source, market] = await Promise.all([
    filterResponse.text(),
    marketResponse.json().then(readMarket),
  ]);

  return { source, market };
}

async function readResponse(response: Response): Promise<Record<string, unknown>> {
  const data: unknown = await response.json();
  if (isRecord(data) === false)
    throw new Error('Ответ локального редактора не распознан.');

  if (response.ok === false) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Операция не выполнена.');
  }

  return data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Array.isArray(value) === false;
}
