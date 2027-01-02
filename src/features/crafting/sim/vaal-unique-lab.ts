// Published, item-specific alternatives, not weighted or correlated replacement outcomes.
// https://poe2db.tw/us/Vaal_Cultivation_Orb#CultivatedUniques
import type { Item } from './item.ts';

import catalogue from '../data/craft-cultivation.json' with { type: 'json' };

export const cultivatedUniques = catalogue;
type Preview = { ok: boolean, message: string, outcome?: string };

function equipmentProblem(item: Item): string {
  if (item.destroyed)
    return 'Предмет уничтожен.';

  if (item.mirrored || item.sanctified)
    return 'Изменения зеркальных и освящённых предметов не моделируются.';

  if (item.corrupted !== true)
    return 'Сначала нужен осквернённый предмет (Corrupted).';

  return '';
}

export function previewCultivation(item: Item, outcome: string): Preview {
  const problem = equipmentProblem(item);
  if (problem || item.rarity !== 'unique')
    return { ok: false, message: problem || 'Нужен уникальный предмет.' };

  if (item.twiceCorrupted)
    return { ok: false, message: 'Повторная культивация Twice Corrupted не подтверждена: только просмотр базы.' };

  const entry = cultivatedUniques.find(row => row.name === item.name);
  if (entry === undefined)
    return { ok: false, message: 'Нет подтверждённого пула для этого имени. Другой уник может целиком смениться осквернённым уником того же класса, а не получить одну строку.' };

  if (!entry.outcomes.includes(outcome))
    return { ok: false, message: 'Такого варианта нет в списке для этого уника.' };

  return { ok: true, outcome, message: 'Возможное ваальское свойство. Сфера заменяет до двух свойств; точная пара и её шанс не установлены.' };
}

// Equipment classes in the emulator; reject future or unknown target kinds until verified.
const architectTargets = new Set(['Amulet', 'Belt', 'Body Armour', 'Boots', 'Bow', 'Buckler', 'Claw', 'Crossbow', 'Dagger', 'Flail', 'Focus', 'Gloves', 'Helmet', 'Jewel', 'One Hand Axe', 'One Hand Mace', 'One Hand Sword', 'Quiver', 'Ring', 'Sceptre', 'Shield', 'Spear', 'Staff', 'Talisman', 'Two Hand Axe', 'Two Hand Mace', 'Two Hand Sword', 'Wand', 'Warstaff']);

export function previewArchitect(item: Item, outcome: 'survived' | 'destroyed'): Preview {
  const problem = equipmentProblem(item);
  if (problem || item.twiceCorrupted)
    return { ok: false, message: problem || 'У предмета уже есть отметка Twice Corrupted.' };

  if (architectTargets.has(item.base.cls) === false)
    return { ok: false, message: 'Для этого класса нет проверенного сценария: только снаряжение или самоцвет.' };

  return { ok: true, outcome, message: outcome === 'destroyed' ? 'Предмет уничтожен. Все его свойства и гнёзда потеряны.' : 'Предмет пережил второе осквернение: Twice Corrupted. Точные изменения не предсказываем.' };
}
