import type { FilterDocument, Rule } from '../../filter/core/studio.ts';

import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../pinia.ts';
import { withChancePreset } from '../../features/chance/chance-preset.ts';
import { withCraftBases } from '../../features/craft-bases/craft-bases.ts';
import { withMapChanges } from '../../features/map-tiers/map-changes.ts';

// A visitor's own show and hide rules for equipment. The key and the fields must survive site updates.
const storageKey = 'loot.base-rules.v1';
const header = 'Loot Studio my bases';
const chanceMarker = 'Hide # Loot Studio chance preset';

export const rarities = [
  ['Normal', 'Белые'],
  ['Magic', 'Магические'],
  ['Rare', 'Редкие'],
] as const;

export const gearClasses = [
  ['Helmets', 'Шлемы'],
  ['Body Armours', 'Нательная броня'],
  ['Gloves', 'Перчатки'],
  ['Boots', 'Сапоги'],
  ['Belts', 'Пояса'],
  ['Rings', 'Кольца'],
  ['Amulets', 'Амулеты'],
  ['Charms', 'Обереги'],
  ['Tower Shields', 'Башенные щиты'],
  ['Crest Shields', 'Гербовые щиты'],
  ['Targes', 'Тарчи'],
  ['Bucklers', 'Баклеры'],
  ['Foci', 'Фокусы'],
  ['Quivers', 'Колчаны'],
  ['Wands', 'Жезлы'],
  ['Sceptres', 'Скипетры'],
  ['Staves', 'Посохи'],
  ['Quarterstaves', 'Боевые посохи'],
  ['Bows', 'Луки'],
  ['Crossbows', 'Арбалеты'],
  ['Spears', 'Копья'],
  ['One Hand Maces', 'Одноручные булавы'],
  ['Two Hand Maces', 'Двуручные булавы'],
  ['One Hand Swords', 'Одноручные мечи'],
  ['Two Hand Swords', 'Двуручные мечи'],
  ['Daggers', 'Кинжалы'],
  ['Traps', 'Ловушки'],
  ['Talismans', 'Талисманы'],
  ['Life Flasks', 'Флаконы здоровья'],
  ['Mana Flasks', 'Флаконы маны'],
] as const;

export type BaseRule = {
  id: number,
  enabled: boolean,
  action: 'Show' | 'Hide',
  rarities: string[],
  // An empty list means every equipment class.
  classes: string[],
  minLevel: number,
  maxLevel: number,
  quality: number,
  sockets: number,
  clean: boolean,
  color: string,
};

export function newBaseRule(id: number): BaseRule {
  return { id, enabled: true, action: 'Show', rarities: ['Normal', 'Magic', 'Rare'], classes: [], minLevel: 82, maxLevel: 100, quality: 0, sockets: 0, clean: false, color: '#8fd3ff' };
}

export function gearClassName(value: string): string {
  return gearClasses.find(([name]) => name === value)?.[1] ?? value;
}

// What the rule does, in words.
export function baseRuleSummary(rule: BaseRule): string {
  if (rule.rarities.length === 0)
    return 'Выбери хотя бы одну редкость, иначе правило не работает';

  const rarity = rarities.filter(([value]) => rule.rarities.includes(value)).map(([, label]) => label.toLowerCase()).join(', ');
  const types = rule.classes.length ? rule.classes.map(gearClassName).join(', ').toLowerCase() : 'вся экипировка';
  const low = Math.min(rule.minLevel, rule.maxLevel);
  const high = Math.max(rule.minLevel, rule.maxLevel);
  const extra = [
    high < 100 ? `уровень ${low}–${high}` : low > 1 ? `уровень ${low}+` : 'любой уровень',
    rule.quality ? `качество ${rule.quality}+` : '',
    rule.sockets ? `гнёзд ${rule.sockets}+` : '',
    rule.clean ? 'без осквернённых' : '',
  ].filter(Boolean).join(', ');

  return `${rule.action === 'Show' ? 'Показывать' : 'Скрывать'}: ${types} (${rarity}), ${extra}`;
}

function read(): BaseRule[] | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (Array.isArray(value) === false)
      return undefined;

    // Fields added later get their defaults.
    return value.map((rule: Partial<BaseRule>, index) => ({ ...newBaseRule(index + 1), ...rule }));
  } catch {
    return undefined;
  }
}

const defineBaseRules = defineStore('base-rules', () => {
  const saved = typeof localStorage === 'undefined' ? undefined : read();

  // `used` остаётся true и после удаления всех правил: тогда старые надо убрать из фильтра.
  return { rules: ref<BaseRule[]>(saved ?? []), used: ref(saved !== undefined) };
});

export const useBaseRulesStore = () => defineBaseRules(pinia);

export function saveBaseRules(rules: BaseRule[]): boolean {
  const store = useBaseRulesStore();
  store.rules = rules;
  store.used = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify(rules));

    return true;
  } catch {
    return false;
  }
}

function conditionLines(rule: BaseRule): string[] {
  const classes = rule.classes.length ? rule.classes : gearClasses.map(([name]) => name);
  const low = Math.min(rule.minLevel, rule.maxLevel);
  const high = Math.max(rule.minLevel, rule.maxLevel);

  return [
    `Rarity ${rule.rarities.join(' ')}`,
    `Class == ${classes.map((name) => `"${name}"`).join(' ')}`,
    ...(low > 1 ? [`ItemLevel >= ${low}`] : []),
    ...(high < 100 ? [`ItemLevel <= ${high}`] : []),
    ...(rule.quality > 0 ? [`Quality >= ${rule.quality}`] : []),
    ...(rule.sockets > 0 ? [`Sockets >= ${rule.sockets}`] : []),
    ...(rule.clean ? ['Corrupted False'] : []),
  ];
}

function actionLines(rule: BaseRule): string[] {
  if (rule.action === 'Hide')
    return [];

  const channels = [1, 3, 5].map((start) => Number.parseInt(rule.color.slice(start, start + 2), 16));

  return ['SetFontSize 40', `SetBorderColor ${channels.join(' ')} 255`, 'SetBackgroundColor 20 28 40 244'];
}

const isEquipmentHide = (rule: Rule): boolean => rule.header.startsWith('Hide') && rule.lines.some((line) => line.startsWith('Class') && line.includes('"Body Armours"'));

// What the downloaded file will check, for previews. Added rules get negative ids, which no editor rule has.
export function previewRules(rules: Rule[]): Rule[] {
  let added = 0;

  return withBaseRules(withMapChanges(withCraftBases(withChancePreset({ preamble: [], rules })))).rules
    .map((rule) => rule.id === 0 ? { ...rule, id: --added } : rule);
}

// The rules go just above the general equipment hiding, so brighter highlights of valuable items still win.
export function withBaseRules(draft: FilterDocument): FilterDocument {
  const { rules: own, used } = useBaseRulesStore();
  if (used === false && own.length === 0)
    return draft;

  const rules = draft.rules.filter((rule) => !rule.header.includes(header));
  const active = own.filter((rule) => rule.enabled && rule.rarities.length);
  const build = (rule: BaseRule, extra: string[] = []): Rule => ({
    id: 0,
    enabled: true,
    header: `${rule.action} # ${header}`,
    lines: [...conditionLines(rule), ...extra, ...actionLines(rule)],
  });

  const general = rules.findIndex(isEquipmentHide);
  rules.splice(general < 0 ? rules.length : general, 0, ...active.map((rule) => build(rule)));

  // The chance preset hides some white bases higher up. A personal show rule wins for exactly those bases.
  const preset = rules.findIndex((rule) => rule.header === chanceMarker);
  const hidden = rules[preset]?.lines.find((line) => line.startsWith('BaseType'));
  if (hidden) {
    const shown = active.filter((rule) => rule.action === 'Show' && rule.rarities.includes('Normal'));
    rules.splice(preset, 0, ...shown.map((rule) => build({ ...rule, rarities: ['Normal'] }, [hidden])));
  }

  return { ...draft, rules };
}
