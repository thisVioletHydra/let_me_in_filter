import type { FilterDocument, Rule } from '../filter/core/studio.ts';

import { conditions, parseFilter, tags, writeFilter } from '../filter/core/studio.ts';

// Visitors keep their edits in this browser, so the key and the format must survive site updates.
// Only the differences from the published filter are stored: fresh prices and rules keep arriving.
const storageKey = 'loot.filter-settings.v1';

// Base rules have no stable id between publications. They are found again by header, conditions and items.
type Ref = { key: string, names: string[], nth: number };

type Change = {
  ref: Ref,
  visibility?: 'Show' | 'Hide',
  enabled?: boolean,
  actions: Record<string, string | null>,
  addLines: string[],
  removeLines: string[],
  addNames: string[],
  removeNames: string[],
};

// The next published rule below. 'top' stays first even when new rules are published above it.
type Placed = { before: Ref | 'top' | null };

export type FilterSettings = {
  version: 1,
  savedAt: string,
  // An imported file replaces the published rules as a whole.
  full?: string,
  changes: Change[],
  removed: Ref[],
  moved: (Placed & { ref: Ref })[],
  added: (Placed & { block: string })[],
};

export function readSettings(): FilterSettings | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as FilterSettings | null;
    const lists = value && [value.changes, value.removed, value.moved, value.added];

    return value?.version === 1 && lists?.every(Array.isArray) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function writeSettings(settings: FilterSettings): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));

    return true;
  } catch {
    return false;
  }
}

export function clearSettings(): void {
  localStorage.removeItem(storageKey);
}

const isAction = (line: string): boolean => /^\s*(?:Set|Play|MinimapIcon\b|CustomAlertSound|Disable|Enable|Continue\b)/u.test(line);
const word = (line: string): string => line.trim().split(/\s/u, 1)[0];
const isBaseType = (line: string): boolean => word(line) === 'BaseType';
const visibilityOf = (rule: Rule): 'Show' | 'Hide' => rule.header.startsWith('Hide') ? 'Hide' : 'Show';

function ruleKey(rule: Rule): string {
  const fixed = conditions(rule).map((line) => line.trim()).filter((line) => !['BaseType', 'StackSize'].includes(word(line)));

  return [rule.header.replace(/^(?:Show|Hide)\b\s*/u, ''), ...fixed.sort()].join('\n');
}

function makeRef(base: Rule[], rule: Rule): Ref {
  const key = ruleKey(rule);

  return { key, names: tags(rule, 'BaseType'), nth: base.filter((entry) => ruleKey(entry) === key).indexOf(rule) };
}

// The closest rule comes first. Rules mostly made of the same items follow, for tiers split into chunks.
function findRules(base: Rule[], ref: Ref): Rule[] {
  const same = base.filter((rule) => ruleKey(rule) === ref.key);
  if (ref.names.length === 0)
    return same.slice(ref.nth, ref.nth + 1);

  const wanted = new Set(ref.names);
  const scored = same.map((rule) => {
    const names = tags(rule, 'BaseType');
    const shared = names.filter((name) => wanted.has(name)).length;

    return { rule, shared, part: shared / (names.length || 1) };
  }).sort((a, b) => b.shared - a.shared);
  if (scored.length === 0 || scored[0].shared === 0)
    return same.length === 1 ? same : [];

  return scored.filter(({ part }, index) => index === 0 || part > 0.5).map(({ rule }) => rule);
}

function compare(before: Rule, after: Rule): Omit<Change, 'ref'> | undefined {
  const actionsOf = (rule: Rule): Map<string, string> => new Map(rule.lines.filter(isAction).map((line) => [word(line), line.trim()]));
  const oldActions = actionsOf(before);
  const newActions = actionsOf(after);
  const actions: Record<string, string | null> = {};

  for (const key of new Set([...oldActions.keys(), ...newActions.keys()])) {
    if (oldActions.get(key) !== newActions.get(key))
      actions[key] = newActions.get(key) ?? null;
  }

  // Item lists are compared by name, so that a price move does not freeze the whole list.
  const byName = conditions(before).some(isBaseType) && conditions(after).some(isBaseType);
  const linesOf = (rule: Rule): string[] => conditions(rule).map((line) => line.trim()).filter((line) => !byName || !isBaseType(line));
  const oldLines = linesOf(before);
  const newLines = linesOf(after);
  const oldNames = byName ? tags(before, 'BaseType') : [];
  const newNames = byName ? tags(after, 'BaseType') : [];
  const change = {
    visibility: visibilityOf(before) === visibilityOf(after) ? undefined : visibilityOf(after),
    enabled: before.enabled === after.enabled ? undefined : after.enabled,
    actions,
    addLines: newLines.filter((line) => !oldLines.includes(line)),
    removeLines: oldLines.filter((line) => !newLines.includes(line)),
    addNames: newNames.filter((name) => !oldNames.includes(name)),
    removeNames: oldNames.filter((name) => !newNames.includes(name)),
  };
  const lists = [Object.keys(actions), change.addLines, change.removeLines, change.addNames, change.removeNames];
  const same = change.visibility === undefined && change.enabled === undefined && lists.every((list) => list.length === 0);

  return same ? undefined : change;
}

// Base rules are numbered in file order, so the longest increasing run of ids is what stayed in place.
function inPlace(ids: number[]): Set<number> {
  const runs: number[][] = [];

  for (const id of ids) {
    let best: number[] = [];

    for (const run of runs) {
      if (run[run.length - 1] < id && run.length > best.length)
        best = run;
    }

    runs.push([...best, id]);
  }

  return new Set(runs.reduce((a, b) => b.length > a.length ? b : a, []));
}

// The draft must be the published filter with edits applied, so that base rules keep their ids.
export function diffSettings(published: string, draft: FilterDocument, kept?: FilterSettings): FilterSettings {
  const base = parseFilter(published).rules;
  const byId = new Map(base.map((rule) => [rule.id, rule]));
  const present = new Set(draft.rules.map((rule) => rule.id));
  const stable = inPlace(draft.rules.filter((rule) => byId.has(rule.id)).map((rule) => rule.id));
  const settings: FilterSettings = { version: 1, savedAt: new Date().toISOString(), changes: [], removed: [], moved: [], added: [] };

  // A moved rule is anchored to a rule that stayed. New rules are placed after the moves, so any base rule works for them.
  let stayed: Ref | null = null;
  let next: Ref | null = null;

  for (let index = draft.rules.length - 1; index >= 0; index -= 1) {
    const rule = draft.rules[index];
    const original = byId.get(rule.id);
    const atTop = draft.rules.slice(0, index).every((entry) => !byId.has(entry.id));
    if (original === undefined) {
      settings.added.unshift({ before: atTop ? 'top' : next, block: writeFilter({ preamble: [], rules: [rule] }).trimEnd() });
      continue;
    }

    const ref = makeRef(base, original);
    next = ref;
    const change = compare(original, rule);
    if (change)
      settings.changes.unshift({ ref, ...change });

    if (stable.has(rule.id))
      stayed = ref;
    else
      settings.moved.unshift({ ref, before: atTop ? 'top' : stayed });
  }

  settings.removed = base.filter((rule) => !present.has(rule.id)).map((rule) => makeRef(base, rule));

  // Edits whose rule is not published right now stay saved until it returns.
  if (kept) {
    const lost = (ref: Ref): boolean => findRules(base, ref).length === 0;
    settings.changes.push(...kept.changes.filter(({ ref }) => lost(ref)));
    settings.removed.push(...kept.removed.filter(lost));
    settings.moved.push(...kept.moved.filter(({ ref }) => lost(ref)));
  }

  return settings;
}

function applyChange(rule: Rule, change: Change): void {
  if (change.visibility)
    rule.header = rule.header.replace(/^(?:Show|Hide)\b/u, change.visibility);

  rule.enabled = change.enabled ?? rule.enabled;
  let lines = rule.lines.filter((line) => !change.removeLines.includes(line.trim()));
  if (change.addNames.length || change.removeNames.length) {
    const names = [...new Set([...tags(rule, 'BaseType'), ...change.addNames])].filter((name) => !change.removeNames.includes(name));
    // A rule without items would match everything, so it is dropped to disabled instead.
    if (names.length === 0)
      rule.enabled = false;
    else
      lines = lines.map((line) => isBaseType(line) ? line.replace(/".*$/u, names.map((name) => `"${name}"`).join(' ')) : line);
  }

  for (const [key, value] of Object.entries(change.actions)) {
    const index = lines.findIndex((line) => isAction(line) && word(line) === key);
    if (value === null)
      lines = lines.filter((line) => word(line) !== key);
    else if (index === -1)
      lines.push(value);
    else
      lines[index] = value;
  }

  rule.lines = [...change.addLines, ...lines];
}

export function applySettings(published: string, settings: FilterSettings): { draft: FilterDocument, missing: number } {
  const draft = parseFilter(published);
  const base = [...draft.rules];
  let missing = 0;
  const locate = (ref: Ref): Rule[] => {
    const found = findRules(base, ref);
    if (found.length === 0)
      missing += 1;

    return found;
  };
  // Every reference is resolved against the untouched rules before any of them changes.
  const changes = settings.changes.map((change) => ({ change, rules: locate(change.ref) }));
  const removed = new Set(settings.removed.flatMap((ref) => locate(ref).slice(0, 1)));
  const moved = settings.moved.map((entry) => ({ rule: locate(entry.ref)[0], before: entry.before }));
  const anchor = (ref: Placed['before']): Rule | 'top' | null | undefined => ref === null || ref === 'top' ? ref : findRules(base, ref)[0];
  const moves = moved.map(({ rule, before }) => ({ rule, target: anchor(before) }));
  let id = base.length;
  const added = settings.added.map(({ block, before }) => ({ rules: parseFilter(block).rules.map((rule) => ({ ...rule, id: ++id })), target: anchor(before) }));

  for (const { change, rules } of changes) {
    for (const rule of rules) applyChange(rule, change);
  }

  draft.rules = draft.rules.filter((rule) => !removed.has(rule));
  // A lost neighbour sends the rule to the top, where it still takes priority.
  const insert = (rules: Rule[], target: Rule | 'top' | null | undefined): void => {
    const index = typeof target === 'object' && target !== null ? draft.rules.indexOf(target) : -1;
    const end = target === null ? draft.rules.length : 0;
    draft.rules.splice(index < 0 ? end : index, 0, ...rules);
  };

  for (const { rule, target } of moves) {
    if (rule === undefined || !draft.rules.includes(rule))
      continue;

    draft.rules.splice(draft.rules.indexOf(rule), 1);
    insert([rule], target);
  }

  // Rules that share a place are inserted together to keep their order.
  const places = Map.groupBy(added, ({ target }) => target);

  for (const [target, entries] of places) insert(entries.flatMap(({ rules }) => rules), target);

  return { draft, missing };
}
