import type { TierList } from '../../@types/itemfilter';
import { picklist } from 'valibot';

// Массив возможных значений размера шрифта
const list: TierList[] = ['S', 'A', 'B', 'C', 'D', 'E'];

// Схема валидации для размера шрифта
const FontSizeSchema = picklist(list);

// Тип для размера шрифта
type FontSizeValibot = typeof list[number];

export {
  FontSizeSchema,
};
export type {
  FontSizeValibot,
};
