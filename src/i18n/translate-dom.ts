// Переводит готовый текст на странице, чтобы у русских и английских экранов был один код.
// Словарь в en.ts; что осталось без перевода, показывает pnpm check:smoke.
import { phrases, patterns } from './en.ts';

const cyrillic = /[А-Яа-яЁё]/u;
const attributes = ['aria-label', 'title', 'placeholder', 'alt', 'data-tip'];

export function translate(text: string): string {
  if (!cyrillic.test(text))
    return text;

  const core = text.trim().replace(/\s+/gu, ' ');
  let found = phrases.get(core);
  if (found === undefined) {
    const rule = patterns.find(([pattern]) => pattern.test(core));
    if (rule)
      found = core.replace(rule[0], (...match) => rule[1](...(match.slice(1, -2) as string[])));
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
