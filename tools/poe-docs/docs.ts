// Разбор сохранённых страниц https://www.pathofexile.com/developer/docs в разделы.
// Сами страницы скачивает человек в браузере: правила GGG запрещают автоматический обход.
import fsPromises from 'node:fs/promises';
import path from 'node:path';

export type Section = { id: string; title: string; text: string };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', emsp: ' ', copy: '©' };

function decode(text: string): string {
  return text.replace(/&(#x?[\da-f]+|\w+);/gi, (match, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? match;

    return String.fromCodePoint(code[1] === 'x' ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1)));
  });
}

function toText(html: string): string {
  const blocks: string[] = [];
  const marked = html
    // Блоки кода прячем, чтобы не потерять в них переносы и отступы.
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g, (_, code: string) => {
      blocks.push(`\n\`\`\`\n${decode(code.replace(/<\/?(?:code|span|a|br)\b[^>]*>/g, '')).trim()}\n\`\`\`\n`);

      return `§§${blocks.length - 1}§§`;
    })
    .replace(/\s+/g, ' ')
    .replace(/<tr\b[^>]*>/g, '\n|')
    .replace(/<\/t[dh]>/g, ' |')
    .replace(/<li\b[^>]*>/g, '\n- ')
    .replace(/<h[1-6]\b[^>]*>/g, '\n\n### ')
    .replace(/<\/?(?:p|div|ul|ol|table|h[1-6]|br)\b[^>]*>/g, '\n')
    // Только настоящие теги: «GET /item-filter/<id>» в тексте должно остаться.
    .replace(/<\/?(?:a|b|i|u|em|strong|code|span|small|sup|sub|li|tr|td|th|thead|tbody|img|hr|dl|dt|dd|blockquote|section|article)\b[^>]*>/g, '');

  return decode(marked)
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/§§(\d+)§§/g, (_, index: string) => blocks[Number(index)] ?? '')
    .trim();
}

export function parsePage(html: string): Section[] {
  // Имя страницы берём из подсвеченного пункта меню, поэтому имя файла может быть любым.
  const active = /<div\s+active\b[^>]*>\s*<a href="([^"]*)"/.exec(html)?.[1];
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1];

  if (active === undefined || main === undefined) return [];

  const page = active.split(/[?#]/)[0]!.replace(/\/$/, '').split('/').pop()!.replace(/\.html?$/, '');
  const sections: Section[] = [];
  // Раздел начинается с article или с заголовка h2/h3 с якорем.
  const parts = main.split(/(?=<article\b|<h[23]\b[^>]*\bid=)/);
  let anchor = '';

  for (const part of parts) {
    anchor = /^<(?:article|h[23])\b[^>]*?\bid="([^"]+)"/.exec(part)?.[1] ?? anchor;

    const heading = /<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/.exec(part)?.[1];
    const text = toText(part);

    if (text === '') continue;

    const title = heading ? toText(heading) : text.split('\n')[0]!.slice(0, 80);
    let id = anchor ? `${page}#${anchor}` : page;

    for (let n = 2; sections.some((section) => section.id === id); n++) id = `${page}#${anchor}-${n}`;

    sections.push({ id, title, text });
  }

  return sections;
}

export async function loadDocs(dir: string): Promise<{ sections: Section[]; savedAt: string }> {
  // Папки может ещё не быть: тогда база пуста.
  const names = await fsPromises.readdir(dir).catch(() => []);
  const pages = await Promise.all(
    names
      .filter((name) => /\.html?$/i.test(name))
      .map(async (name) => {
        const file = path.join(dir, name);
        const [html, stats] = await Promise.all([fsPromises.readFile(file, 'utf8'), fsPromises.stat(file)]);

        return { sections: parsePage(html), time: stats.mtimeMs };
      }),
  );

  const found = pages.filter((page) => page.sections.length > 0);
  const byId = new Map(found.flatMap((page) => page.sections).map((section) => [section.id, section]));
  const savedAt = found.length > 0 ? new Date(Math.min(...found.map((page) => page.time))).toISOString().slice(0, 10) : '';

  return { sections: [...byId.values()], savedAt };
}

export function search(sections: Section[], query: string, limit = 8): Section[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  return sections
    .map((section) => {
      const title = `${section.id} ${section.title}`.toLowerCase();
      const text = section.text.toLowerCase();
      const found = words.filter((word) => title.includes(word) || text.includes(word)).length;
      const score = words.reduce((sum, word) => sum + (title.includes(word) ? 10 : 0) + Math.min(text.split(word).length - 1, 5), 0);

      return { section, score: found * 100 + score };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((hit) => hit.section);
}
