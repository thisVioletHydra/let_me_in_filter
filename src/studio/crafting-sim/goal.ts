// When a preset is lost: its goal can no longer be reached, so going on only burns currency.
import type { Affix, CraftData } from './data.ts';
import { apply } from './engine.ts';
import { limit, modText } from './item.ts';
import type { Item, Random } from './item.ts';

// What the item must hold once a step is done. `open` also accepts a free slot it could still land in.
export type Need = { mod: string, why: string, min?: number, affix?: string, fractured?: boolean, open?: boolean, count?: number };
export type GoalStep = { use: string, omens?: string[], need?: Need[] };

function met(item: Item, need: Need): boolean {
  const found = item.mods.filter((mod) => {
    if (mod.hidden || (need.fractured && !mod.fractured))
      return false;

    if (need.affix !== undefined && mod.affix !== need.affix)
      return false;

    const text = modText(item, mod);

    return new RegExp(need.mod, 'u').test(text) && Number(/\d+/u.exec(text)?.[0] ?? 0) >= (need.min ?? 0);
  }).length >= (need.count ?? 1);
  if (found || !need.open)
    return found;

  return item.mods.filter(mod => mod.affix === need.affix as Affix).length < limit(item);
}

// Why the craft is lost after `done` steps, or nothing while it can still be finished.
export function brick(data: CraftData, item: Item, steps: GoalStep[], done: number, random: Random = Math.random): string | undefined {
  if (item.destroyed)
    return 'Предмет уничтожен.';
  const failed = steps[done - 1]?.need?.find(need => !met(item, need));
  if (failed)
    return failed.why;
  const next = steps[done];
  if (next === undefined || next.use === 'reveal')
    return undefined;
  // The next step refuses this item however the dice fall.
  let message = '';
  for (let tries = 0; tries < 12; tries++) {
    const result = apply(data, item, next.use, next.omens ?? [], random);
    if (result.ok)
      return undefined;
    message = result.message;
  }

  return `${next.use} сюда уже не ляжет: ${message.charAt(0).toLowerCase()}${message.slice(1)}`;
}
