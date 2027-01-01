// When a preset is lost. A preset is data: its goal, its steps and the checkpoints of the steps that matter.
// The rest is worked out from the item and the crafting rules, so a new preset needs no code.
import type { CraftData, PoolMod } from './data.ts';
import type { Item, Mod, Random, Result } from './item.ts';

import { apply } from './engine.ts';
import { forgeItems } from './forge.ts';
import { vialClasses } from './blood.ts';
import { modText, range } from './item.ts';
import { sources } from './sources.ts';

// What the finished item is for: lines matching `mod`, at least `count` of them, with a first number of `min` or more.
export type Goal = { mod: string, name: string, min?: number, affix?: string, count?: number };
// A checkpoint: what must be on the item once the step is done, however possible it stays on paper.
type Need = Goal & { fractured?: boolean };
export type GoalStep = { use: string, omens?: string[], need?: Need[], target?: Goal };

export const matches = (text: string, goal: Goal): boolean => new RegExp(goal.mod, 'u').test(text) && Number(/\d+/u.exec(text)?.[0] ?? 0) >= (goal.min ?? 0);
export const best = (mod: PoolMod | { text: string }): string => mod.text.replace(range, (...found: string[]) => found[2]!);

function counts(item: Item, mod: Mod, need: Need): boolean {
  if (mod.hidden || (need.fractured && mod.fractured !== true))
    return false;

  return (need.affix === undefined || mod.affix === need.affix) && matches(modText(item, mod), need);
}


// Targeted recipes instruct the player to click a specific line, not to accept whichever a random
// eligible mark happens to choose. Normal free crafting still permits every legal target.
export function targetMatches(item: Item, step: GoalStep | undefined, index?: number): boolean {
  if (step?.target === undefined)
    return true;

  const mod = item.mods[index ?? -1];

  return mod !== undefined && mod.forge === undefined && counts(item, mod, step.target);
}

export function guidedRefusal(item: Item, step: GoalStep | undefined, name: string, omens: string[], target?: number): string | undefined {
  if (step === undefined)
    return undefined;

  const missing = (step.omens ?? []).filter(omen => !omens.includes(omen));
  if (missing.length)
    return `Сначала включи: ${missing.join(', ')}.`;

  if (step.use !== name)
    return 'Сейчас по шагу нужно другое.';

  return targetMatches(item, step, target) ? undefined : `Нажми на свойство: ${step.target?.name}.`;
}

// The simulator/checker may take a targeted step by clicking any matching legal modifier. Do not
// turn apply()'s missing-target refusal into an automatic choice in the actual workshop.
export function applyStep(data: CraftData, item: Item, step: GoalStep, random: Random): Result {
  const targeted = step.target !== undefined || forgeItems[step.use] !== undefined || vialClasses[step.use] !== undefined;
  if (targeted === false)
    return apply(data, item, step.use, step.omens ?? [], random);

  const indices = item.mods.map((_, index) => index).filter(index => targetMatches(item, step, index));
  let last: Result = { item, ok: false, used: [], message: `Нет подходящего свойства: ${step.target?.name ?? step.use}.` };

  for (const index of indices) {
    last = apply(data, item, step.use, step.omens ?? [], random, index);
    if (last.ok)
      return last;
  }

  return last;
}

const held = (item: Item, need: Need) => item.mods.filter(mod => counts(item, mod, need)).length;
const wanted = (goal: Goal) => goal.count ?? 1;

// The next step refuses this item however the dice fall.
function refusal(data: CraftData, item: Item, next: GoalStep, random: Random): string | undefined {
  let message = '';

  for (let tries = 0; tries < 12; tries++) {
    const result = applyStep(data, item, next, random);
    if (result.ok)
      return undefined;

    message = result.message;
  }

  return `${next.use} сюда уже не ляжет: ${message.charAt(0).toLowerCase()}${message.slice(1)}`;
}

function outOfReach(data: CraftData, item: Item, steps: GoalStep[], done: number, goal: Goal[]): string | undefined {
  const lost = goal.find(entry => held(item, entry) + sources(data, item, steps.slice(done), entry) < wanted(entry));
  if (lost === undefined)
    return undefined;

  return done < steps.length ? `Дальше по рецепту взять неоткуда: ${lost.name}.` : `Не вышло: ${lost.name}.`;
}

export type Plan = { steps: GoalStep[], goal?: Goal[] };

// Why the craft is lost after `done` steps, or nothing while it can still be finished.
export function brick(data: CraftData, item: Item, preset: Plan, done: number, random: Random = Math.random): string | undefined {
  if (item.destroyed)
    return 'Предмет уничтожен.';

  const failed = preset.steps[done - 1]?.need?.find(need => held(item, need) < wanted(need));
  if (failed)
    return `Контрольная точка не пройдена: нет ${failed.name}.`;

  const next = preset.steps[done];
  const refused = next === undefined || next.use === 'reveal' ? undefined : refusal(data, item, next, random);

  return refused ?? outOfReach(data, item, preset.steps, done, preset.goal ?? []);
}
