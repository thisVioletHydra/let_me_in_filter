// Переводит готовый текст на странице, чтобы у русских и английских экранов был один код.
// Словари: ui.json, words.json, game-words.json и patterns.ts; что осталось без перевода, показывает pnpm check:smoke.
import { patterns } from './patterns.ts';

import ui from './ui.json';

// Числа в ключах заменены на #, чтобы одна строка покрывала любые цены и значения.
const numbers = /\d+(?:[.,]\d+)?/gu;
const words = new Map<string, string>();
const phrases = new Map<string, string>(Object.entries(ui));

// Feature-specific exact phrases travel with the lazy feature instead of the startup dictionary.
export function registerPhrases(extra: Record<string, string>): void {
  for (const [key, value] of Object.entries(extra)) {
    if (!phrases.has(key)) phrases.set(key, value);
  }
}


function byTemplate(core: string): string | undefined {
  const values = core.match(numbers) ?? [];
  const template = words.get(core.replace(numbers, '#'));
  let index = 0;

  return template?.replace(/#/gu, (mark) => values[index++] ?? mark);
}

const cyrillic = /[А-Яа-яЁё]/u;
const attributes = ['aria-label', 'title', 'placeholder', 'alt', 'data-tip'];

export function translate(text: string): string {
  if (!cyrillic.test(text))
    return text;

  const core = text.trim().replace(/\s+/gu, ' ');
  let found = phrases.get(core) ?? byTemplate(core);
  if (found === undefined) {
    const rule = patterns.find(([pattern]) => pattern.test(core));
    if (rule)
      found = core.replace(rule[0], (...match) => rule[1](...(match.slice(1, -2) as string[])));
  }

  // Составная строка «раздел · тир · зона» переводится по частям.
  if (found === undefined && core.includes(' · ')) {
    const parts = core.split(' · ').map((part) => translate(part));
    const joined = parts.join(' · ');
    found = joined === core ? undefined : joined;
  }

  if (found === undefined)
    return text;

  const start = /^\s*/u.exec(text)?.[0] ?? '';
  const end = /\s*$/u.exec(text)?.[0] ?? '';

  return start + found + end;
}

function text(node: Node): void {
  const value = node.nodeValue ?? '';
  const next = translate(value);
  if (next !== value)
    node.nodeValue = next;
}

function element(node: Element): void {
  for (const name of attributes) {
    const value = node.getAttribute(name);
    const next = value === null ? null : translate(value);
    if (next !== null && next !== value)
      node.setAttribute(name, next);
  }
}

function tree(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE)
    return text(root);

  if (!(root instanceof Element))
    return;

  element(root);

  for (const child of root.childNodes)
    tree(child);
}

// Словари грузятся только в английской версии и до первого экрана, чтобы тексты не мигали.
export async function loadWords(): Promise<void> {
  const loaded = await Promise.all([import('./game-words.json'), import('./words.json')]);

  for (const file of loaded) {
    for (const [russian, value] of Object.entries(file.default))
      words.set(russian, value);
  }
}

export function translatePage(): void {
  document.documentElement.lang = 'en';
  tree(document.body);
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'characterData')
        text(change.target);
      else if (change.type === 'attributes')
        element(change.target as Element);
      else
        change.addedNodes.forEach(tree);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
}
