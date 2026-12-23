import type { FilterDocument, Rule } from '../filter/core/studio.ts';

import { ref } from 'vue';
import { command, conditions, rulePool, tags } from '../filter/core/studio.ts';

// A visitor's own changes to what maps hide. The key and the fields must survive site updates.
const storageKey = 'loot.map-changes.v1';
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

function read(): MapChange[] | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');

    return Array.isArray(value) ? value.map((change: MapChange) => ({ ...change, gemLevels: change.gemLevels ?? [] })) : undefined;
  } catch {
    return undefined;
  }
}

export const mapChanges = ref<MapChange[]>((typeof localStorage === 'undefined' ? undefined : read()) ?? []);

export function saveMapChanges(changes: MapChange[]): boolean {
  mapChanges.value = changes;
  try {
    localStorage.setItem(storageKey, JSON.stringify(changes));

    return true;
  } catch {
    return false;
  }
}

export const sameTarget = (a: MapChange, b: MapChange): boolean => a.kind === b.kind && a.target === b.target && a.gemLevels.join() === b.gemLevels.join();

export function setMapChange(change: MapChange): boolean {
  return saveMapChanges([...mapChanges.value.filter((entry) => !sameTarget(entry, change)), change]);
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

// The narrower choice wins: an item over its group, a group over its tier.
function changeFor(rule: Rule, name: string): MapChange | undefined {
  const changes = mapChanges.value;
  const item = changes.find((change) => change.kind === 'item' && change.target === name
    && (change.gemLevels.length === 0 || change.gemLevels.includes(gemLevelOf(rule))));
  if (item)
    return item;

  const set = changes.find((change) => change.kind === 'set' && change.names?.includes(name));
  if (set)
    return set;

  const wide = changes.find((change) => change.kind === 'pool' && change.target === rulePool(rule))
    ?? changes.find((change) => change.kind === 'tier' && change.target === tierOf(rule));
  // Hiding a whole category never takes the expensive tiers with it.
  const spared = wide?.hideFrom !== undefined && valuable.has(tierOf(rule) ?? '');

  return spared ? undefined : wide;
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
  const change = zoneHide ? mapChanges.value.find((entry) => entry.kind === 'group' && entry.target === groupTarget(rule)) : undefined;
  if (change === undefined)
    return [rule];

  const rewritten: ChangedRule = { ...rule, origin: rule.header, lines: rule.lines.map((line) => isArea(line) ? `AreaLevel >= ${change.hideFrom}` : line) };

  return change.hideFrom === undefined ? [] : [rewritten];
}

export function withMapChanges(draft: FilterDocument): FilterDocument {
  if (mapChanges.value.length === 0)
    return draft;

  const source = draft.rules.filter((rule) => !rule.header.includes(marker));
  const shown = new Set(source.filter((rule) => !isHide(rule)).flatMap((rule) => tags(rule, 'BaseType')));
  const rules = source.flatMap((rule) => {
    const names = tags(rule, 'BaseType');

    return names.length ? changeNamed(rule, names, shown) : changeGroup(rule);
  });

  return { ...draft, rules };
}
