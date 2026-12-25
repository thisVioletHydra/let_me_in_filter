import { computed } from 'vue';
import { russianTexts } from '../../studio/catalog/studio-item-info.ts';

import reference from '../../data/reference-items.json';
import aliases from '../../data/item-aliases.json';

// Russian display names and everyday forms (lowercased) → English catalog name.
const russianToEnglish = computed(() => {
  const map = new Map<string, string>();

  for (const [english, info] of Object.entries({ ...reference.ru, ...russianTexts() } as Record<string, { ru?: string }>)) {
    if (info.ru)
      map.set(info.ru.toLowerCase(), english);
  }

  for (const [english, forms] of Object.entries(aliases as Record<string, string[]>)) {
    for (const form of forms)
      map.set(form.toLowerCase(), english);
  }

  return map;
});

type Index = { forms: Map<string, string>, matcher: RegExp | undefined, lower: Map<string, string> };

// Every text block on a guide page asks for the same index, so it is built once per set of names.
const indexes = new WeakMap<Set<string>, Index>();

function indexOf(known: Set<string>): Index {
  const forms = russianToEnglish.value;
  const cached = indexes.get(known);
  if (cached?.forms === forms)
    return cached;

  const names = new Set(known);

  for (const [form, english] of forms) if (known.has(english)) names.add(form);

  // Longest first so that "Chaos Orb" wins over "Orb".
  const alternation = [...names].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
  const matcher = names.size ? new RegExp(String.raw`(?<![\p{L}\p{N}_])(${alternation})(?![\p{L}\p{N}_])`, 'giu') : undefined;
  const index = { forms, matcher, lower: new Map([...known].reverse().map((name) => [name.toLowerCase(), name])) };
  indexes.set(known, index);

  return index;
}

// Catalog names (English or Russian forms) that a guide text may mention.
export function nameMatcher(known: Set<string>): RegExp | undefined {
  return indexOf(known).matcher;
}

// Case-insensitive lookup: an English catalog name, or a Russian form of one.
export function englishName(text: string, known: Set<string>): string | undefined {
  if (known.has(text)) return text;

  const lower = text.toLowerCase();
  const exact = indexOf(known).lower.get(lower);
  if (exact) return exact;

  const english = russianToEnglish.value.get(lower);

  return english && known.has(english) ? english : undefined;
}
