// How many of the remaining steps could still put a wanted line on the item, by the rules alone, without dice.
import type { Affix, CraftData, PoolMod } from './data.ts';
import type { Goal, GoalStep } from './goal.ts';
import type { Item } from './item.ts';

import { fits } from './data.ts';
import { affixLimit } from './item.ts';
import { revealFloor } from './reveal.ts';
import { best, matches } from './goal.ts';

const orbs = /(?:Orb of Transmutation|Orb of Augmentation|Regal Orb|Exalted Orb|Orb of Alchemy|Chaos Orb)$/u;
const levels: Record<string, [number, number]> = {
  'Orb of Transmutation': [44, 70],
  'Orb of Augmentation': [44, 70],
  'Regal Orb': [35, 50],
  'Exalted Orb': [35, 50],
  'Chaos Orb': [35, 50],
};

function minimum(use: string): number {
  const tier = /^(Greater|Perfect) (.+)$/u.exec(use);

  return tier === null ? 0 : levels[tier[2]!]?.[tier[1] === 'Greater' ? 0 : 1] ?? 0;
}

function forced(omens: string[], family: string): Affix | undefined {
  if (omens.includes(`Omen of Sinistral ${family}`))
    return 'p';

  return omens.includes(`Omen of Dextral ${family}`) ? 's' : undefined;
}

type Roll = { affix?: Affix, floor: number, abyss: boolean, limit: number };

// Whether the pool of this throw holds a matching modifier that has a place to go.
function rolls(data: CraftData, item: Item, goal: Goal, roll: Roll): boolean {
  const taken = new Set(item.mods.map(mod => mod.group));
  const free = (mod: PoolMod) => item.mods.filter(entry => entry.affix === mod.affix).length < roll.limit;

  return data.mods.some(mod => (roll.abyss || !mod.abyss) && mod.level <= item.level && mod.level >= roll.floor && !taken.has(mod.group)
    && (roll.affix === undefined || mod.affix === roll.affix) && (goal.affix === undefined || mod.affix === goal.affix) && free(mod)
    && (mod.spawn.find(([tag]) => item.base.tags.includes(tag))?.[1] ?? 0) > 0 && matches(best(mod), goal));
}

function supplies(data: CraftData, item: Item, step: GoalStep, goal: Goal): number {
  const omens = step.omens ?? [];
  const hidden = item.mods.find(mod => mod.hidden);
  if (step.use === 'reveal' && hidden?.markReplacement) {
    const remaining = { ...item, mods: item.mods.filter(mod => mod !== hidden) };

    return rolls(data, remaining, goal, { affix: hidden.affix, floor: revealFloor(hidden), abyss: true, limit: affixLimit(item, hidden.affix) }) ? 1 : 0;
  }

  if (hidden?.markReplacement)
    return 0;

  if (step.use === 'reveal')
    return hidden && rolls(data, item, goal, { affix: hidden.affix, floor: hidden.level, abyss: true, limit: 4 }) ? 1 : 0;

  if (orbs.test(step.use)) {
    // Chaos takes one off first, so a full side does not stop it.
    const limit = step.use.endsWith('Chaos Orb') ? 4 : /Transmutation|Augmentation/u.test(step.use) ? 1 : 3;
    const found = rolls(data, item, goal, { affix: forced(omens, 'Exaltation'), floor: minimum(step.use), abyss: false, limit });

    return found ? omens.includes('Omen of Greater Exaltation') || step.use === 'Orb of Alchemy' ? 2 : 1 : 0;
  }

  const mark = item.mods.find(mod => mod.group === 'Essence of the Abyss' || /^(?:Bears the )?Mark of the Abyssal Lord$/u.test(mod.text));
  if (mark && /(?:Jawbone|Rib|Collarbone)$/u.test(step.use)) {
    const remaining = { ...item, mods: item.mods.filter(mod => mod !== mark) };

    return rolls(data, remaining, goal, { affix: mark.affix, floor: step.use.startsWith('Ancient') ? 40 : 0, abyss: true, limit: affixLimit(item, mark.affix) }) ? 1 : 0;
  }

  if (/(?:Jawbone|Rib|Collarbone)$/u.test(step.use))
    return rolls(data, item, goal, { affix: forced(omens, 'Necromancy'), floor: step.use.startsWith('Ancient') ? 40 : 0, abyss: true, limit: 3 }) ? 1 : 0;

  const effect = data.essences.find(entry => entry.name === step.use)?.effects.find(entry => fits(entry.on, item.base.cls));

  return effect && (goal.affix === undefined || effect.affix === goal.affix) && matches(best(effect), goal) ? 1 : 0;
}

export function sources(data: CraftData, item: Item, steps: GoalStep[], goal: Goal): number {
  return steps.reduce((total, step) => total + supplies(data, item, step, goal), 0);
}
