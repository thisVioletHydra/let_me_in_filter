import descriptions from '../../data/item-descriptions.ru.json';
import reference from '../../data/reference-items.json';
import aliases from '../../data/item-aliases.json';

// Russian display names and everyday forms (lowercased) → English catalog name.
const russianToEnglish = new Map<string, string>();
for (const [english, info] of Object.entries({ ...reference.ru, ...descriptions } as Record<string, { ru?: string }>)) {
  if (info.ru)
    russianToEnglish.set(info.ru.toLowerCase(), english);
}
for (const [english, forms] of Object.entries(aliases as Record<string, string[]>)) {
  for (const form of forms)
    russianToEnglish.set(form.toLowerCase(), english);
}

// Catalog names (English or Russian forms) that a guide text may mention, longest first so that "Chaos Orb" wins over "Orb".
export function nameMatcher(known: Set<string>): RegExp | undefined {
  const names = new Set<string>();
  for (const name of known) names.add(name);
  for (const [form, english] of russianToEnglish) if (known.has(english)) names.add(form);
  if (names.size === 0) return undefined;
  const alternation = [...names].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
  return new RegExp(String.raw`(?<![\p{L}\p{N}_])(${alternation})(?![\p{L}\p{N}_])`, 'giu');
}

// Case-insensitive lookup: an English catalog name, or a Russian form of one.
export function englishName(text: string, known: Set<string>): string | undefined {
  if (known.has(text)) return text;
  const lower = text.toLowerCase();
  const exact = [...known].find((name) => name.toLowerCase() === lower);
  if (exact) return exact;
  const english = russianToEnglish.get(lower);
  return english && known.has(english) ? english : undefined;
}
