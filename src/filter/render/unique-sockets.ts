import type { FilterDocument, Rule } from '../core/studio.ts';

import { socketLimit } from '../../features/crafting/sim/gear.ts';
import { command, setCommand } from '../core/studio.ts';
import { acceptsExactBase } from '../core/base-compatibility.ts';

import craft from '../../features/crafting/data/craft-sim.json' with { type: 'json' };
import uniques from '../../shared/data/uniques.json' with { type: 'json' };
import baseTypes from '../data/poe2-base-types.json' with { type: 'json' };

const classes = new Map(craft.bases.map(base => [base.name, base.cls]));
const known = new Set(baseTypes);

// A drop exposes the base, so every unique sharing it must be below the cutoff.
export function withUniqueSockets(draft: FilterDocument, prices: { base: string, price: number | null }[] = uniques.items): FilterDocument {
  const cheap = [...Map.groupBy(prices, item => item.base)]
    .filter(([, items]) => items.every(item => item.price !== null && item.price > 0 && item.price < 1))
    .map(([base]) => base)
    .filter(base => known.has(base) && acceptsExactBase(base))
    .sort();
  const byLimit = Map.groupBy(cheap, base => socketLimit(classes.get(base) ?? ''));
  const rules = draft.rules.flatMap(rule => {
    if (rule.header !== 'Show # Extra socket | any base')
      return [rule];

    const limit = Number(command(rule, 'Sockets').replace(/\D/gu, '')) - 1;
    const names = byLimit.get(limit) ?? [];
    const result: Rule[] = [rule];

    for (let start = 0; start < names.length; start += 20) {
      const group = names.slice(start, start + 20);
      const unique = { ...rule, header: 'Show # Exceptional unique', lines: rule.lines.filter(line => line.trim()) };
      setCommand(unique, 'Class', '');
      setCommand(unique, 'BaseType', '== ' + group.map(name => `"${name}"`).join(' '));
      setCommand(unique, 'Rarity', 'Unique');
      unique.lines.push('PlayEffect Purple');
      result.push(unique);
    }

    return result;
  });

  return { ...draft, rules: rules.map((rule, index) => ({ ...rule, id: index + 1 })) };
}
