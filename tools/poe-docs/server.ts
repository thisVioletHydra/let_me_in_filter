// MCP-сервер (stdio) с документацией API PoE из папки pages/. В сеть не ходит.
import { serve } from '../mcp-stdio.ts';
import { loadDocs, search } from './docs.ts';

import url from 'node:url';

const PAGES = url.fileURLToPath(new URL('pages', import.meta.url));
const EMPTY = `База пуста. Сохраните в браузере страницы https://www.pathofexile.com/developer/docs (index, authorization, reference, game, data, changelog) в папку ${PAGES}.`;

const text = { type: 'string' };
const TOOLS = [
  { name: 'list_docs', description: 'Оглавление сохранённой документации API Path of Exile: id и названия разделов.', inputSchema: { type: 'object', properties: {} } },
  { name: 'search_docs', description: 'Поиск по документации API Path of Exile (запрос по-английски). Возвращает id и начало подходящих разделов.', inputSchema: { type: 'object', properties: { query: text }, required: ['query'] } },
  { name: 'read_doc', description: 'Полный текст раздела по id из list_docs или search_docs, например reference#itemfilters-post. Id без # читает всю страницу.', inputSchema: { type: 'object', properties: { id: text }, required: ['id'] } },
];

async function call(name: string, args: Record<string, unknown>): Promise<string> {
  // Читаем на каждый вызов: пересохранённые страницы видны без перезапуска.
  const { sections, savedAt } = await loadDocs(PAGES);

  if (sections.length === 0) return EMPTY;

  const head = `Страницы сохранены: ${savedAt}.\n\n`;

  if (name === 'list_docs') return head + sections.map((s) => `${s.id} — ${s.title}`).join('\n');

  if (name === 'search_docs') {
    const hits = search(sections, String(args.query ?? ''));

    return head + (hits.map((s) => `## ${s.id} — ${s.title}\n${s.text.slice(0, 300)}`).join('\n\n') || 'Ничего не найдено.');
  }

  const id = String(args.id ?? '');
  const found = sections.filter((s) => s.id === id || (!id.includes('#') && s.id.startsWith(`${id}#`)));

  return head + (found.map((s) => s.text).join('\n\n') || `Раздела «${id}» нет, посмотрите list_docs.`);
}

await serve({ name: 'poe-docs', tools: TOOLS, call });
