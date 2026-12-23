import type { FilterDocument, Rule } from '../filter/core/studio.ts';

import { ref } from 'vue';
import { command, conditions, tags } from '../filter/core/studio.ts';

// A visitor's own changes to what maps hide. The key and the fields must survive site updates.
const storageKey = 'loot.map-changes.v1';
const marker = 'Loot Studio my map change';

export type MapChange = {
  // An item name, or the conditions of a hiding rule that lists no items.
  target: string,
  kind: 'item' | 'group',
  // Undefined shows it at every level.
  hideFrom?: number,
  // Uncut gems are changed only for the levels of the card that was clicked.
  gemLevels: number[],
  label: string,
};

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

function changeItem(rules: Rule[], { target, hideFrom, gemLevels }: MapChange): Rule[] {
  const result: Rule[] = [];
  let first = -1;
  let shown = false;
  for (const rule of rules) {
    const names = tags(rule, 'BaseType');
    const affected = names.includes(target) && (gemLevels.length === 0 || gemLevels.includes(gemLevelOf(rule)));
    if (affected === false) {
      result.push(rule);
      continue;
    }

    if (first < 0)
      first = result.length;

    const rest = names.filter((name) => name !== target);
    if (rest.length)
      result.push(withoutName(rule, rest));

    // Hiding by zone is replaced by the choice. Show rules lose their upper zone limit and keep their looks.
    const zoneHide = isHide(rule) && rule.lines.some(isArea);
    if (zoneHide)
      continue;

    const own = withoutName(rule, [target]);
    own.id = rest.length ? 0 : rule.id;
    own.lines = own.lines.filter((line) => !(isArea(line) && line.includes('<')));
    shown ||= !isHide(rule) && rule.enabled;
    result.push(own);
  }

  if (first < 0)
    return rules;

  const gems = gemLevels.map((level) => [`GemLevel == ${level}`]);
  const added: Rule[] = (gems.length ? gems : [[]]).flatMap((gem) => {
    const lines = [`BaseType == "${target}"`, ...gem];
    const hide = hideFrom === undefined ? [] : [{ id: 0, enabled: true, header: `Hide # ${marker}`, lines: [...lines, `AreaLevel >= ${hideFrom}`] }];
    const show = shown ? [] : [{ id: 0, enabled: true, header: `Show # ${marker}`, lines: [...lines, 'SetFontSize 36'] }];

    return [...hide, ...show];
  });
  result.splice(first, 0, ...added);

  return result;
}

function changeGroup(rules: Rule[], { target, hideFrom }: MapChange): Rule[] {
  return rules.flatMap((rule) => {
    const match = isHide(rule) && rule.lines.some(isArea) && groupTarget(rule) === target;
    if (match === false)
      return [rule];

    return hideFrom === undefined ? [] : [{ ...rule, lines: rule.lines.map((line) => isArea(line) ? `AreaLevel >= ${hideFrom}` : line) }];
  });
}

export function withMapChanges(draft: FilterDocument): FilterDocument {
  if (mapChanges.value.length === 0)
    return draft;

  let rules = draft.rules.filter((rule) => !rule.header.includes(marker));
  for (const change of mapChanges.value)
    rules = change.kind === 'item' ? changeItem(rules, change) : changeGroup(rules, change);

  return { ...draft, rules };
}
