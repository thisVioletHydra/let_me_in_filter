import type { FilterDocument, Rule } from '../../filter/core/studio.ts';

import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';
import { tags } from '../../filter/core/studio.ts';
import { earnings } from './earnings.ts';

// A visitor's own choice of craft highlights. The key must survive site updates.
const storageKey = 'loot.craft-bases.skip.v1';

// Highlighted until the visitor decides otherwise: the finished item sells for at least this and the craft pays off.
export const minSaleDiv = 1;

// Bases the owner collects although there are no prices to count their craft with.
export const unpricedBases = ['Khanda'];

// Every base the filter can frame for crafting. A test keeps the list and the filter together.
export const filterBases = [...earnings.map(row => row.base), ...unpricedBases];
export const defaultBases = [...earnings.filter(row => row.sale >= minSaleDiv && row.net > 0).map(row => row.base), ...unpricedBases];
const defaultSkipped = filterBases.filter(base => !defaultBases.includes(base));

// Unticked bases stay in the file as a commented out twin of their rule, so that they can be ticked again.
const off = ' | off';

function read(): string[] | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');

    return Array.isArray(value) ? filterBases.filter(base => value.includes(base)) : undefined;
  } catch {
    return undefined;
  }
}

const defineCraftBases = defineStore('craft-bases', () => ({
  skipped: ref<string[]>((typeof localStorage === 'undefined' ? undefined : read()) ?? defaultSkipped),
}));

export const useCraftBasesStore = () => defineCraftBases(pinia);

export function saveCraftBases(selected: string[]): boolean {
  const store = useCraftBasesStore();
  store.skipped = filterBases.filter(base => !selected.includes(base));
  try {
    localStorage.setItem(storageKey, JSON.stringify(store.skipped));

    return true;
  } catch {
    return false;
  }
}

const isCraftRule = (rule: Rule): boolean => /^Show # (?:Magic bases|White craft bases)/u.test(rule.header);
const isBaseType = (line: string): boolean => line.trim().startsWith('BaseType');
const twinKey = (rule: Rule): string => [rule.header.replace(off, ''), ...rule.lines.filter(line => !isBaseType(line)).map(line => line.trim())].join('\n');

function withNames(rule: Rule, names: string[], enabled: boolean): Rule[] {
  if (names.length === 0)
    return [];

  const lines = rule.lines.map(line => isBaseType(line) ? line.replace(/".*$/u, names.map(name => `"${name}"`).join(' ')) : line);
  const header = rule.header.replace(off, '') + (enabled ? '' : off);

  return [{ ...rule, header, lines, enabled }];
}

// `shared` ignores this browser's choice: the result is meant for other players.
export function withCraftBases(draft: FilterDocument, shared = false): FilterDocument {
  const skipped = new Set(shared ? defaultSkipped : useCraftBasesStore().skipped);
  const twins = Map.groupBy(draft.rules.filter(isCraftRule), twinKey);
  const rules = draft.rules.flatMap((rule) => {
    if (!isCraftRule(rule))
      return [rule];

    const group = twins.get(twinKey(rule)) ?? [rule];
    if (group[0] !== rule)
      return [];

    // A rule the visitor switched off in the editor stays off.
    const whole = group.find(entry => !entry.header.endsWith(off));
    const all = group.flatMap(entry => tags(entry, 'BaseType'));
    const names = filterBases.filter(base => all.includes(base));
    const ordered = [...names, ...all.filter(name => !names.includes(name))];

    return [
      ...withNames(rule, ordered.filter(name => !skipped.has(name)), whole?.enabled ?? true),
      ...withNames(rule, ordered.filter(name => skipped.has(name)), false),
    ];
  });

  return { ...draft, rules };
}
