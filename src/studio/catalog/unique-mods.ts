// Poe.ninja rolls numbers into ranges such as (80-117), while the guide stores one roll. Matching by the
// text with numbers replaced by # finds the translation, and the item's own numbers are put back into it.

export function createModTranslator(guides: Iterable<{ mods?: Record<string, string> }>): (en: string, mods?: Record<string, string>) => string | undefined {
  const templates = new Map<string, string>();

  for (const guide of guides)
    for (const [en, ru] of Object.entries(guide.mods ?? {})) {
      const key = en.replaceAll(/\d+/gu, '#');
      if (!templates.has(key))
        templates.set(key, ru);
    }

  return (en, mods = {}) => {
    if (Object.hasOwn(mods, en))
      return mods[en];

    const ru = templates.get(en.replaceAll(/\d+/gu, '#'));
    const values = en.match(/\d+/gu) ?? [];
    if (ru === undefined || (ru.match(/\d+/gu) ?? []).length !== values.length)
      return undefined;

    let index = 0;

    return ru.replaceAll(/\d+/gu, () => values[index++]);
  };
}
