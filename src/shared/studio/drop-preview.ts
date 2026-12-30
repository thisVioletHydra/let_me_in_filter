import type { Rule } from '#filter/core/studio.ts';

import { command, conditions } from '#filter/core/studio.ts';

export type Drop = {
  base: string
  itemClass: string
  rarity: string
  itemLevel: number
  areaLevel: number
  gemLevel: number
  stack: number
  waystoneTier: number
  unidentifiedItemTier?: number
  quality: number
  sockets: number
  corrupted?: boolean
  magicName?: string
  identified: boolean
};

const compare = new Map<string, (left: number, right: number) => boolean>([
  ['=', (left, right) => left === right],
  ['==', (left, right) => left === right],
  ['!', (left, right) => left !== right],
  ['!=', (left, right) => left !== right],
  ['<', (left, right) => left < right],
  ['<=', (left, right) => left <= right],
  ['>', (left, right) => left > right],
  ['>=', (left, right) => left >= right],
]);
const numberFields = new Map<string, keyof Drop>([
  ['ItemLevel', 'itemLevel'],
  ['AreaLevel', 'areaLevel'],
  ['GemLevel', 'gemLevel'],
  ['StackSize', 'stack'],
  ['WaystoneTier', 'waystoneTier'],
  ['UnidentifiedItemTier', 'unidentifiedItemTier'],
  ['Quality', 'quality'],
  ['Sockets', 'sockets'],
]);
const rarities = ['Normal', 'Magic', 'Rare', 'Unique'];
const sounds = ['PlayAlertSound', 'PlayAlertSoundPositional'];
const customSounds = ['CustomAlertSound', 'CustomAlertSoundOptional'];
const displayActions = [
  'SetTextColor',
  'SetBorderColor',
  'SetBackgroundColor',
  'SetFontSize',
  'PlayEffect',
  'MinimapIcon',
  ...sounds,
  ...customSounds,
];

function valuesOf(value: string): string[] {
  return (value.match(/"[^"]*"|#[^\r\n]*|[^\s"#]+/gu) ?? [])
    .filter((token) => !token.startsWith('#'))
    .map((token) => token.replace(/^"|"$/gu, ''));
}

function matchCondition(line: string, item: Drop): boolean | undefined {
  const source = line.trimStart();
  const match = /^\w+/u.exec(source);
  if (match === null || match === undefined)
    return undefined;

  const [key] = match;
  const input = source.slice(key.length).trimStart();
  const operator = /^(?:==|!=|<=|>=|[=<>!])/u.exec(input)?.[0];
  const values = valuesOf(operator === undefined ? input : input.slice(operator.length));
  const comparison = operator ?? '=';
  const negated = operator === '!' || operator === '!=';
  const field = numberFields.get(key);
  if (field !== undefined) {
    const literal = values[0];
    const actual = item[field];
    if (typeof actual !== 'number' || !Number.isFinite(actual) || !/^\d+$/u.test(literal ?? ''))
      return undefined;

    return compare.get(comparison)?.(actual, Number(literal));
  }

  if (key === 'HasExplicitMod' && operator === '>=' && values[0] === '1') {
    // The game reads no mods from an unidentified item. Russian affix names cannot be compared with the filter's English ones.
    if (item.identified === null || item.identified === undefined)
      return false;

    if (item.rarity !== 'Magic' || !item.magicName || /[а-яё]/iu.test(item.magicName))
      return undefined;

    const title = ' ' + item.magicName + ' ';

    return values.slice(1).some((value) => title.includes(' ' + value + ' '));
  }

  if (key === 'Identified' || key === 'Corrupted') {
    const flag = key === 'Identified' ? item.identified : item.corrupted ?? false;

    return values.length === 1 && ['True', 'False'].includes(values[0])
      ? ((values[0] === 'True') === flag) !== negated
      : undefined;
  }

  if (key === 'Rarity') {
    const actual = rarities.indexOf(item.rarity);

    return negated
      ? values.every((value) => value !== item.rarity)
      : values.some((value) => compare.get(comparison)?.(actual, rarities.indexOf(value)));
  }

  if (key === 'BaseType' || key === 'Class') {
    const actual = (key === 'BaseType' ? item.base : item.itemClass).toLowerCase();
    if (actual === '')
      return undefined;

    const found = values.some((value) => operator === '=='
      ? actual === value.toLowerCase()
      : actual.includes(value.toLowerCase()));

    return found !== negated;
  }

  return undefined;
}

export function previewDrop(rules: Rule[], item: Drop): { rule: Rule, overrides: number[], unresolved: number[] } {
  const actions = new Map<string, string>();
  const overrides: number[] = [];
  const unresolved: number[] = [];
  let current: Rule = { id: 0, header: 'Show', enabled: true, lines: [] };

  for (const rule of rules) {
    if (!rule.enabled)
      continue;

    const results = conditions(rule).map((line) => matchCondition(line, item));
    if (results.includes(false))
      continue;

    if (results.includes(undefined)) {
      unresolved.push(rule.id);
      continue;
    }

    overrides.push(rule.id);
    current = rule;

    for (const key of displayActions) {
      const value = command(rule, key);
      if (value === '')
        continue;

      if (sounds.includes(key)) {
        for (const sound of sounds) actions.delete(sound);
      }

      if (customSounds.includes(key)) {
        for (const sound of customSounds) actions.delete(sound);
      }

      actions.set(key, value);
    }

    if (!rule.lines.some((line) => /^\s*Continue\s*(?:#.*)?$/u.test(line)))
      break;
  }

  return { rule: { ...current, lines: [...actions].map(([key, value]) => `${key} ${value}`) }, overrides, unresolved };
}

export function previewSound(rule: Rule): { label: string, id?: number, volume: number } {
  const custom = customSounds.map((key) => valuesOf(command(rule, key))).find((entry) => entry.length);
  if (custom && custom[0].toLowerCase() !== 'none') {
    const volume = Number(custom[1] ?? '100');

    return { label: `${custom[0]} · ${volume === 0 ? 'выключен' : `${volume} / 300`}`, volume };
  }

  const positional = valuesOf(command(rule, 'PlayAlertSoundPositional'));
  const [id, raw] = positional.length ? positional : valuesOf(command(rule, 'PlayAlertSound'));
  if (id === undefined || id.toLowerCase() === 'none')
    return { label: 'Нет', volume: 0 };

  const volume = Number(raw ?? '50');

  return { label: `№${id}${positional.length ? ' · 3D' : ''} · ${volume === 0 ? 'выключен' : `${volume} / 300`}`, id: Number(id), volume };
}
