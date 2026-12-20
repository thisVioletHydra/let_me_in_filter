import descriptions from '../../data/item-descriptions.ru.json';

// Russian display name → English catalog name, from the item descriptions file.
const russianToEnglish = new Map<string, string>();
for (const [english, info] of Object.entries(descriptions as Record<string, { ru?: string }>)) {
  if (info.ru)
    russianToEnglish.set(info.ru, english);
}

// Catalog names (English or Russian) that a guide text may mention, longest first so that "Chaos Orb" wins over "Orb".
export function nameMatcher(known: Set<string>): RegExp | undefined {
  const names = new Set<string>();
  for (const name of known) names.add(name);
  for (const [ru, english] of russianToEnglish) if (known.has(english)) names.add(ru);
  if (names.size === 0) return undefined;
  const alternation = [...names].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
  return new RegExp(String.raw`(?<![\p{L}\p{N}_])(${alternation})(?![\p{L}\p{N}_])`, 'giu');
}

export function englishName(text: string, known: Set<string>): string | undefined {
  if (known.has(text)) return text;
  const english = russianToEnglish.get(text);
  return english && known.has(english) ? english : undefined;
}
