import type { FilterDocument, Rule } from '../../filter/core/studio.ts';

import { ref } from 'vue';
import { tags } from '../../filter/core/studio.ts';

// A visitor's own choice of craft highlights. The key must survive site updates.
const storageKey = 'loot.craft-bases.skip.v1';

// The bases the published filter frames for crafting. A test keeps the list and the filter together.
export const filterBases = ['Attuned Wand', 'Siphoning Wand', 'Ornate Knife', 'Plate Piercer', 'Blacksteel Sabatons', 'Gemini Bow'];

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');

    return Array.isArray(value) ? filterBases.filter(base => value.includes(base)) : [];
  } catch {
    return [];
  }
}

export const skippedCraftBases = ref<string[]>(typeof localStorage === 'undefined' ? [] : read());

export function saveCraftBases(selected: string[]): boolean {
  skippedCraftBases.value = filterBases.filter(base => !selected.includes(base));
  try {
    localStorage.setItem(storageKey, JSON.stringify(skippedCraftBases.value));

    return true;
  } catch {
    return false;
  }
}

const isCraftRule = (rule: Rule): boolean => /^Show # (?:Magic bases|White craft bases)/u.test(rule.header);

// Takes unticked bases out of the craft highlights. A rule with no bases left would match everything, so it goes.
export function withCraftBases(draft: FilterDocument): FilterDocument {
  const skipped = new Set(skippedCraftBases.value);
  if (skipped.size === 0)
    return draft;

  const rules = draft.rules.flatMap((rule) => {
    if (!isCraftRule(rule))
      return [rule];

    const names = tags(rule, 'BaseType');
    const kept = names.filter(name => !skipped.has(name));
    if (kept.length === names.length)
      return [rule];

    if (kept.length === 0)
      return [];

    const lines = rule.lines.map(line => line.trim().startsWith('BaseType')
      ? line.replace(/".*$/u, kept.map(name => `"${name}"`).join(' '))
      : line);

    return [{ ...rule, lines }];
  });

  return { ...draft, rules };
}
