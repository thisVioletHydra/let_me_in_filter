import type { Phrase } from './secrets.ts';

import data from './data/annotations.json';

export type Annotation = { ru: string, kind: Phrase, description: Phrase, url?: string, art?: string };
export const annotations: Record<string, Annotation> = data;
const normalized = (text: string) => text.replaceAll('’', "'");
const keys = Object.keys(annotations).sort((a, b) => b.length - a.length);
const pattern = new RegExp('(' + keys.map(name => name.replaceAll("'", "['’']").replaceAll('.', '\\.')).join('|') + ')', 'gu');

export function annotate(text: string): { text: string, name?: string }[] {
  return text.split(pattern).filter(Boolean).map(part => {
    const name = normalized(part);

    return { text: part, name: annotations[name] ? name : undefined };
  });
}
