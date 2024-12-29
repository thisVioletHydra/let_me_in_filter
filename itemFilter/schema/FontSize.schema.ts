import type { TierList } from '../../@types/itemfilter';
import { picklist } from 'valibot';
import { tierList } from '../rules/tierList';

// Массив возможных значений размера шрифта
const list: TierList[] = tierList;

// Схема валидации для размера шрифта
const FontSizeSchema = picklist(list);

// Тип для размера шрифта
type FontSizeValibot = typeof list[number];
// Function to map fontSize to the corresponding line
function mapFontSize(fontSize?: TierList): string | undefined {
  if (typeof fontSize !== 'string')
    return undefined;

  const tier = {
    SS: 45,
    S: 42,
    A: 39,
    B: 36,
    C: 32,
    D: 28,
    E: 24,
    F: 20,
  } as const;

  const key = fontSize.toUpperCase() as keyof typeof tier;

  return `SetFontSize ${String(tier[key])}`;
}
export {
  FontSizeSchema,
  mapFontSize,
};
export type {
  FontSizeValibot,
};
