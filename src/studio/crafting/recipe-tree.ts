import type { CraftNode } from '../../data/craft-trees.ts';

import { parts } from './materials.ts';

type Recipe = { result: string, outcomes: string, steps: string[][] };

function leaf(id: string, tone: 'good' | 'trash', title: string, result: string, detail: string): CraftNode {
  return { id, use: [], title, result, tone, details: [detail] };
}

// Превращает пошаговый рецепт в дерево: шаги идут цепочкой, проверки расходятся на две ветки.
export function recipeTree(recipe: Recipe, root: CraftNode, gate?: number): CraftNode {
  function step(index: number, path: string): CraftNode {
    const [item, label, hint] = recipe.steps[index];
    const id = path + index;
    const node: CraftNode = {
      id,
      use: item === '' ? [] : parts(item),
      title: item === '' ? label : undefined,
      result: item === '' ? '' : label,
      details: [hint],
    };
    const trash = leaf(id + 'x', 'trash', 'Отложить или продать', 'Дальше не трать.', recipe.outcomes);

    if (index === recipe.steps.length - 1) {
      // Последний шаг без расходника это перековка: у неё случайный исход.
      const good = leaf(id + 'w', 'good', gate === undefined ? 'Выпало нужное' : 'Забираем', recipe.result, recipe.outcomes);
      node.branches = gate === undefined
        ? [{ when: 'Успех', node: good }, { when: 'Мимо', node: trash }]
        : [{ when: 'Готово', node: good }];
    } else if (gate !== undefined && index === gate - 1) {
      node.branches = [{ when: 'Immune to Chill', node: step(index + 1, path) }, { when: 'Мимо', node: trash }];
    } else if (item === '') {
      node.branches = [{ when: 'Подошёл', node: step(index + 1, path) }, { when: 'Мимо', node: trash }];
    } else if (recipe.steps[index + 1][0] === 'Omen of Dextral Exaltation' && item === 'Regal Orb') {
      node.branches = [
        { when: 'Выпал суффикс', node: step(index + 2, path + 's') },
        { when: 'Выпал префикс', node: step(index + 1, path) },
      ];
    } else {
      node.branches = [{ when: 'Дальше', node: step(index + 1, path) }];
    }

    return node;
  }

  return { ...root, branches: [{ when: 'Шаг 1', node: step(0, 's') }] };
}
