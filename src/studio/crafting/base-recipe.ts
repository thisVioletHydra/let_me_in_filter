import type { CraftBase } from './trade.ts';

import crafts from '../../data/magic-crafts.json';

// Рецепт для основы: белые жезл и обувь идут своими шагами, оружию под метку добавляется подготовка.
export function baseRecipe(base: CraftBase, white: boolean) {
  if (white && base.kind === 'boots') return crafts.whiteBoots;

  if (white && base.kind === 'wand') return crafts.white;

  if (white && base.compOnly) {
    const weapon = base.kind === 'staff' ? crafts.staff : crafts.crossbow;
    const prepare = [ 'Greater Orb of Transmutation', 'Проверка префикса и суффикса', 'Примени сферу превращения и сферу усиления. Зажми Alt. Слабый префикс урона — остановись. Если скорости ещё нет и один суффикс можно заменить, переходи к сущности.' ];

    return { ...weapon, steps: [prepare, ...weapon.steps] };
  }

  return crafts[base.kind as keyof typeof crafts];
}
