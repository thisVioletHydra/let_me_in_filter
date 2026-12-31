import type { Rule } from '#filter/core/studio.ts';

import { command, groupOf, rulePool, tags } from '#filter/core/studio.ts';

// Match the precise BaseType form accepted by splitItem. Partial names and class rules
// cannot be promised to affect only the sample displayed in the editor.
export function inspectorScope(rule: Rule | undefined, itemName: string) {
  const bases = rule ? tags(rule, 'BaseType') : [];
  const exact = rule !== undefined && /^==\s+(?:"[^"]+"\s*)+$/u.test(command(rule, 'BaseType'));
  if (exact && bases.length === 1) {
    return {
      title: 'Один тип предмета',
      description: `Изменения для ${bases[0]}, при выполнении остальных условий правила.`,
      canSplit: false,
    };
  }

  if (exact && bases.length > 1) {
    return {
      title: 'Несколько типов: ' + bases.length,
      description: `Названий в правиле: ${bases.length}. Изменятся все совпадения, а не только предмет на сцене.`,
      canSplit: bases.includes(itemName),
    };
  }

  return {
    title: 'Все совпадения правила',
    description: 'Изменятся все предметы, подходящие под условия этого правила. Точное число заранее неизвестно.',
    canSplit: false,
  };
}

export function inspectorGroupTargets(rule: Rule | undefined, rules: Rule[]): number {
  return rule ? rules.filter(entry => entry.id !== rule.id && groupOf(entry) === groupOf(rule) && rulePool(entry) === rulePool(rule)).length : 0;
}
