import type { Market } from '#market/snapshot';

import { isRecord } from '../../market/is-record.ts';
import { bootProgress } from '../../app/boot.ts';
import { filterQuery, marketQuery, queryClient } from '../../app/queries.ts';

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
  const [source, market] = await Promise.all([
    queryClient.fetchQuery({ ...filterQuery, staleTime: 0 }).finally(bootProgress),
    queryClient.fetchQuery({ ...marketQuery, staleTime: 0 }).finally(bootProgress),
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
