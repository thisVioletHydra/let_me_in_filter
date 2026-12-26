import type { CraftBase } from './trade.ts';

import { baseRecipe } from './base-recipe.ts';
import { parts, price, stepCost } from './materials.ts';
import { craftProfit } from './profit.ts';

import bases from '../../data/magic-bases.json' with { type: 'json' };
import crafts from '../../data/magic-crafts.json' with { type: 'json' };

// The numbers behind the calculator of a recipe and behind the list of what pays best.
export function craftNumbers(base: CraftBase, white: boolean) {
  const recipe = baseRecipe(base, white);
  const budget = recipe.steps.flatMap(([item]) => parts(item)).reduce((total, item) => total + price(item), 0);
  const setup = white ? stepCost(recipe.steps.slice(0, 1)) : 0;
  const success = recipe === crafts.whiteBoots ? Number(stepCost(recipe.steps.slice(3)).toFixed(6)) : 0;
  const label = white ? base.whiteFinish : base.finishPrice;
  const amount = Number.parseFloat(label ?? '');
  const sale = !base.compOnly && label?.endsWith('Divine') && Number.isFinite(amount) ? amount : undefined;
  const chance = base.kind === 'ring' ? undefined : ['dagger', 'bow'].includes(base.kind) ? 25 : 33.3333;

  return { budget, setup, success, sale, chance, materials: Number((budget - setup - success).toFixed(6)) };
}

// Blue bases only: for white ones the share that survives the first step is unknown.
export const earnings = bases.filter(base => base.focus).flatMap((base) => {
  const { materials, sale, chance } = craftNumbers(base, false);
  if (base.cost === undefined || sale === undefined || chance === undefined)
    return [];

  const { cost, net } = craftProfit(base.cost, 0, 1, materials, chance / 100, sale, 0);

  return [{ base: base.base, ru: base.ru, kind: base.kind, cost, sale, lots: base.offersEnd ?? 0, net }];
}).sort((a, b) => b.net - a.net);
