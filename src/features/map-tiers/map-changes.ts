import type { FilterDocument, Rule } from '../../filter/core/studio.ts';

import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';
import { command, conditions, rulePool, tags } from '../../filter/core/studio.ts';

// A visitor's own changes to what maps hide. The key and the fields must survive site updates.
// The list order is the priority. The first version had no order of its own and is read once.
const storageKey = 'loot.map-changes.v2';
const unorderedKey = 'loot.map-changes.v1';
const marker = 'Loot Studio my map change';

export type MapChange = {
  // An item name, a pool, a tier code or the conditions of a hiding rule.
  target: string,
  // A pool is a market group such as Abyss, a group is one rule without items, a set is the visitor's own list.
  kind: 'item' | 'set' | 'group' | 'pool' | 'tier',
  names?: string[],
  // Undefined shows it at every level.
  hideFrom?: number,
  // Uncut gems are changed only for the levels of the card that was clicked.
  gemLevels: number[],
  label: string,
};

// A rewritten rule remembers where it came from, so the page keeps its group and tier.
export type ChangedRule = Rule & { origin?: string };

// The order a new change takes: the narrower choice goes above the wider one.
const rank = { item: 0, set: 1, group: 2, pool: 3, tier: 4 } as const;

function read(): MapChange[] | undefined {
  try {
    const ordered = localStorage.getItem(storageKey);
    const value: unknown = JSON.parse(ordered ?? localStorage.getItem(unorderedKey) ?? 'null');
    if (Array.isArray(value) === false)
      return undefined;

    const changes = value.map((change: MapChange) => ({ ...change, gemLevels: change.gemLevels ?? [] }));

    return ordered === null ? changes.sort((a, b) => rank[a.kind] - rank[b.kind]) : changes;
  } catch {
    return undefined;
  }
}

const defineMapChanges = defineStore('map-changes', () => ({
  changes: ref<MapChange[]>((typeof localStorage === 'undefined' ? undefined : read()) ?? []),
}));

export const useMapChangesStore = () => defineMapChanges(pinia);

export function saveMapChanges(changes: MapChange[]): boolean {
  useMapChangesStore().changes = changes;
  try {
    localStorage.setItem(storageKey, JSON.stringify(changes));

    return true;
  } catch {
    return false;
  }
}

export const sameTarget = (a: MapChange, b: MapChange): boolean => a.kind === b.kind && a.target === b.target && a.gemLevels.join() === b.gemLevels.join();

export function setMapChange(change: MapChange): boolean {
  const next = [...useMapChangesStore().changes];
  const same = next.findIndex((entry) => sameTarget(entry, change));
  if (same >= 0) {
    next[same] = change;
  } else {
    const wider = next.findIndex((entry) => rank[entry.kind] > rank[change.kind]);
    next.splice(wider < 0 ? next.length : wider, 0, change);
  }

  return saveMapChanges(next);
}

export function moveMapChange(from: number, to: number): void {
  const next = [...useMapChangesStore().changes];
  next.splice(to, 0, ...next.splice(from, 1));
  saveMapChanges(next);
}

export function groupTarget(rule: Rule): string {
  return conditions(rule).map((line) => line.trim()).filter((line) => !line.startsWith('AreaLevel')).sort().join('\n');
}

const isHide = (rule: Rule): boolean => rule.header.startsWith('Hide');
const isArea = (line: string): boolean => line.trimStart().startsWith('AreaLevel');
const gemLevelOf = (rule: Rule): number => Number(command(rule, 'GemLevel').replace(/\D/gu, ''));

function withoutName(rule: Rule, names: string[]): Rule {
  const list = names.map((name) => `"${name}"`).join(' ');

  return { ...rule, lines: rule.lines.map((line) => line.trimStart().startsWith('BaseType') ? line.replace(/".*$/u, list) : line) };
}

const tierOf = (rule: Rule): string | undefined => /Market tier (\w+)/u.exec(rule.header)?.[1];
const valuable = new Set(['SSS', 'SS', 'S']);

function covers(change: MapChange, rule: Rule, name: string): boolean {
  if (change.kind === 'item')
    return change.target === name && (change.gemLevels.length === 0 || change.gemLevels.includes(gemLevelOf(rule)));

  if (change.kind === 'set')
    return change.names?.includes(name) === true;

  if (change.kind === 'pool')
    return change.target === rulePool(rule);

  return change.kind === 'tier' && change.target === tierOf(rule);
}

// The highest change in the list that covers the item wins.
function changeFor(rule: Rule, name: string): MapChange | undefined {
  return useMapChangesStore().changes.find((change) => {
    const wide = change.kind === 'pool' || change.kind === 'tier';
    // Hiding a whole category never takes the expensive tiers with it.
    const spared = wide && change.hideFrom !== undefined && valuable.has(tierOf(rule) ?? '');

    return spared === false && covers(change, rule, name);
  });
}

// Rules that list items are split, so that only the chosen ones change.
function changeNamed(rule: Rule, names: string[], shown: Set<string>): Rule[] {
  const parts = Map.groupBy(names, (name) => changeFor(rule, name));
  if (parts.size === 1 && parts.has(undefined))
    return [rule];

  const zoneHide = isHide(rule) && rule.lines.some(isArea);
  // A hiding rule of the visitor without a zone limit is left as it is.
  if (isHide(rule) && zoneHide === false)
    return [rule];

  const result: ChangedRule[] = [];
  const untouched = parts.get(undefined);
  if (untouched)
    result.push(withoutName(rule, untouched));

  // The untouched part keeps the rule number.
  let id = untouched ? 0 : rule.id;
  const origin = rule.header;

  for (const [change, part] of parts) {
    if (change === undefined)
      continue;

    // Items that are only ever hidden have no look of their own, so they get a plain one.
    const listed = zoneHide ? part.filter((name) => shown.has(name) === false) : part;
    if (change.hideFrom === undefined && listed.length === 0)
      continue;

    // A chosen level replaces the published one. It is added once: by the show rule, or by the hide rule of an item without one.
    const hidden = zoneHide ? listed : part;
    if (change.hideFrom !== undefined && hidden.length) {
      const lines = conditions(withoutName(rule, hidden)).filter((line) => isArea(line) === false);
      result.push({ id: 0, enabled: rule.enabled, header: `Hide # ${marker}`, origin, lines: [...lines, `AreaLevel >= ${change.hideFrom}`] });
    }

    if (listed.length === 0)
      continue;

    const own = withoutName(rule, listed);
    if (zoneHide) {
      const lines = conditions(own).filter((line) => isArea(line) === false);
      result.push({ id: 0, enabled: rule.enabled, header: `Show # ${marker}`, origin, lines: [...lines, 'SetFontSize 36'] });
    } else {
      // Show rules lose their upper zone limit and keep their looks.
      result.push({ ...own, id, lines: own.lines.filter((line) => !(isArea(line) && line.includes('<'))) });
      id = 0;
    }
  }

  return result;
}

function changeGroup(rule: Rule): Rule[] {
  const zoneHide = isHide(rule) && rule.lines.some(isArea);
  const change = zoneHide ? useMapChangesStore().changes.find((entry) => entry.kind === 'group' && entry.target === groupTarget(rule)) : undefined;
  if (change === undefined)
    return [rule];

  const rewritten: ChangedRule = { ...rule, origin: rule.header, lines: rule.lines.map((line) => isArea(line) ? `AreaLevel >= ${change.hideFrom}` : line) };

  return change.hideFrom === undefined ? [] : [rewritten];
}

export function withMapChanges(draft: FilterDocument): FilterDocument {
  if (useMapChangesStore().changes.length === 0)
    return draft;

  const source = draft.rules.filter((rule) => !rule.header.includes(marker));
  const shown = new Set(source.filter((rule) => !isHide(rule)).flatMap((rule) => tags(rule, 'BaseType')));
  const rules = source.flatMap((rule) => {
    const names = tags(rule, 'BaseType');

    return names.length ? changeNamed(rule, names, shown) : changeGroup(rule);
  });

  return { ...draft, rules };
}
