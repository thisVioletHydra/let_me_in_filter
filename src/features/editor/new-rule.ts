import type { Rule } from '#filter/core/studio.ts';

import { acceptsExactBase } from '#filter/core/base-compatibility.ts';
import { conditions, tags, writeFilter } from '#filter/core/studio.ts';
import { checkFilter } from '#filter/validation/validate.ts';

import baseTypes from '#filter/data/poe2-base-types.json' with { type: 'json' };
import localizedBases from '#shared/data/base-names.ru.json' with { type: 'json' };

export type NewRuleInput = {
  base: string
  visibility: 'Show' | 'Hide'
  name: string
};

const marker = 'Пользовательское правило';
// An exact known base is mandatory. Never embed arbitrary input into filter syntax.
const safeBase = (base: string): boolean => acceptsExactBase(base) && !/["\\\p{C}\p{Zl}\p{Zp}]/u.test(base);
// The trade-derived catalogue also contains combined unique display names.
// Only names confirmed by the game's localized base dictionary are offered.
const canonicalNames = new Set(Object.values(localizedBases.bases));
const names = [...new Set(baseTypes.filter(base => canonicalNames.has(base) && safeBase(base)))].sort((a, b) => a.localeCompare(b));
const knownBases = new Map(names.map(base => [base.toLowerCase(), base]));
export const exactRuleBase = (input: string): string | undefined => knownBases.get(input.trim().toLowerCase());

export function suggestRuleBases(input: string): string[] {
  const term = input.trim().toLowerCase();

  if (term.length === 0) return [];

  const matches = names.filter(name => name.toLowerCase().includes(term));

  return matches.sort((a, b) => Number(!a.toLowerCase().startsWith(term)) - Number(!b.toLowerCase().startsWith(term))).slice(0, 8);
}

export function validRuleTitle(value: string): boolean {
  return value.trim().length <= 80 && !/[\p{C}\p{Zl}\p{Zp}]/u.test(value);
}

export function customRule(rule: Rule): boolean {
  return /^(?:Show|Hide) # Пользовательское правило(?:$|:)/u.test(rule.header);
}

export function customRuleTitle(rule: Rule): string {
  return customRule(rule) ? rule.header.split('# ' + marker + ': ')[1] ?? '' : '';
}

export function makeCustomRule(id: number, input: NewRuleInput): Rule | undefined {
  const base = exactRuleBase(input.base);
  const name = input.name.trim() || base;

  if (!base || !name || !validRuleTitle(input.name)) return undefined;

  if (input.visibility !== 'Show' && input.visibility !== 'Hide') return undefined;

  const rule: Rule = {
    id,
    header: `${input.visibility} # ${marker}: ${name}`,
    enabled: true,
    lines: [`BaseType == "${base}"`, ...(input.visibility === 'Show' ? ['SetFontSize 36', 'SetBorderColor 225 180 84 255'] : [])],
  };

  return checkFilter(writeFilter({ preamble: [], rules: [rule] })).some(issue => issue.severity === 'error') ? undefined : rule;
}

export function rulesForBase(rules: Rule[], base: string): number {
  return rules.filter(rule => tags(rule, 'BaseType').some(name => name.toLowerCase() === base.toLowerCase())).length;
}

export function duplicateCustomRule(rules: Rule[], candidate: Rule): boolean {
  return rules.some(rule => rule.enabled && rule.header === candidate.header && conditions(rule).join('\n') === conditions(candidate).join('\n'));
}

// Confirmation is requested once. Re-check the captured rule by identity and id after the await.
export async function removeConfirmedRule(
  getRules: () => Rule[],
  rule: Rule,
  confirm: () => Promise<boolean>,
): Promise<number | undefined> {
  const id = rule.id;
  const confirmed = await confirm();

  if (confirmed === false) return undefined;

  const rules = getRules();
  const position = rules.findIndex(entry => entry.id === id);

  if (position < 0 || rules[position] !== rule) return undefined;

  rules.splice(position, 1);

  return position;
}
