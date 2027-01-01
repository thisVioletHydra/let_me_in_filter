// Sandbox editing only: a legal natural affix may be chosen deliberately, never rolled as currency.
import type { CraftData, PoolMod } from './data.ts';
import type { Item, Result } from './item.ts';

import { affixKey } from './affix-identity.ts';
import { make, pool, range } from './item.ts';

export const manualOrigin = 'Manual test';
export type ManualSelection = { key: string, rolls: number[] };

export function manualRefusal(item: Item): string | undefined {
  if (item.destroyed)
    return 'Предмет уничтожен.';

  if (item.corrupted)
    return 'Осквернённый предмет нельзя менять вручную.';

  if (item.mirrored)
    return 'Зеркальную копию нельзя менять вручную.';

  if (item.sanctified)
    return 'Освящённый предмет нельзя менять вручную.';

  if (item.rarity === 'unique')
    return 'Уникальному предмету нельзя добавлять обычные свойства.';

  if (item.mods.some(mod => mod.hidden))
    return 'Сначала раскрой скрытое свойство.';

  return undefined;
}

export function manualBase(item: Item): Item {
  // Confirming a modifier creates a test magic base; a magic base is never silently upgraded to rare.
  return item.rarity === 'normal' ? { ...item, rarity: 'magic' } : item;
}

export function manualCandidates(data: CraftData, item: Item): PoolMod[] {
  return manualRefusal(item) ? [] : pool(data, manualBase(item));
}

export function manualRanges(text: string) {
  return [...text.matchAll(range)].map(([, start, end]) => ({
    min: Math.min(Number(start), Number(end)),
    max: Math.max(Number(start), Number(end)),
    step: start!.includes('.') || end!.includes('.') ? .1 : 1,
  }));
}

export function validManualRolls(text: string, rolls: number[]): boolean {
  const ranges = manualRanges(text);

  return rolls.length === ranges.length && ranges.every(({ min, max, step }, index) => {
    const value = rolls[index]!;
    const scaled = value / step;
    const inRange = value >= min && value <= max;

    return Number.isFinite(value) && inRange && Math.abs(scaled - Math.round(scaled)) < 1e-6;
  });
}

export function addManualModifier(data: CraftData, item: Item, selection: ManualSelection): Result {
  const fail = (message: string): Result => ({ item, message, ok: false, used: [] });
  const blocked = manualRefusal(item);
  if (blocked)
    return fail(blocked);

  const selected = manualCandidates(data, item).find(mod => affixKey(mod) === selection.key);
  if (selected === undefined)
    return fail('Это свойство сейчас недоступно для предмета.');

  if (validManualRolls(selected.text, selection.rolls) === false)
    return fail('Значения вне допустимого диапазона.');

  const mod = { ...make(selected, () => 0), rolls: [...selection.rolls], origin: [manualOrigin] };
  const changed = { ...manualBase(item), mods: [...item.mods, mod] };

  return { item: changed, message: 'Тестовое свойство добавлено вручную. Валюта не потрачена.', ok: true, used: [] };
}
