// When a preset is lost. A preset is data: its goal, its steps and the checkpoints of the steps that matter.
// The rest is worked out from the item and the crafting rules, so a new preset needs no code.
import type { CraftData, PoolMod } from './data.ts';
import { apply } from './engine.ts';
import { modText, range } from './item.ts';
import type { Item, Mod, Random } from './item.ts';
import { sources } from './sources.ts';

// What the finished item is for: lines matching `mod`, at least `count` of them, with a first number of `min` or more.
export type Goal = { mod: string, name: string, min?: number, affix?: string, count?: number };
// A checkpoint: what must be on the item once the step is done, however possible it stays on paper.
export type Need = Goal & { fractured?: boolean };
export type GoalStep = { use: string, omens?: string[], need?: Need[] };

export const matches = (text: string, goal: Goal): boolean => new RegExp(goal.mod, 'u').test(text) && Number(/\d+/u.exec(text)?.[0] ?? 0) >= (goal.min ?? 0);
export const best = (mod: PoolMod | { text: string }): string => mod.text.replace(range, (...found: string[]) => found[2]!);

function counts(item: Item, mod: Mod, need: Need): boolean {
  if (mod.hidden || (need.fractured && mod.fractured !== true))
    return false;

  return (need.affix === undefined || mod.affix === need.affix) && matches(modText(item, mod), need);
}

const held = (item: Item, need: Need) => item.mods.filter(mod => counts(item, mod, need)).length;
const wanted = (goal: Goal) => goal.count ?? 1;

// The next step refuses this item however the dice fall.
function refusal(data: CraftData, item: Item, next: GoalStep, random: Random): string | undefined {
  let message = '';
  for (let tries = 0; tries < 12; tries++) {
    const result = apply(data, item, next.use, next.omens ?? [], random);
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

export type Preset = { steps: GoalStep[], goal?: Goal[] };

// Why the craft is lost after `done` steps, or nothing while it can still be finished.
export function brick(data: CraftData, item: Item, preset: Preset, done: number, random: Random = Math.random): string | undefined {
  if (item.destroyed)
    return 'Предмет уничтожен.';
  const failed = preset.steps[done - 1]?.need?.find(need => held(item, need) < wanted(need));
  if (failed)
    return `Контрольная точка не пройдена: нет ${failed.name}.`;
  const next = preset.steps[done];
  const refused = next === undefined || next.use === 'reveal' ? undefined : refusal(data, item, next, random);

  return refused ?? outOfReach(data, item, preset.steps, done, preset.goal ?? []);
}
