import type { Rarity } from '../../@types/itemfilter';
import { array, picklist, union } from 'valibot';

// Массив возможных значений редкости
const list: Rarity[] = ['Normal', 'Magic', 'Unique', 'Rare'];

// Схема валидации для редкости
const RaritySchema = union([picklist(list), array(picklist(list))]);

// Тип для редкости
type RarityValibot = typeof list[number] | (typeof list[number])[];

export {
  RaritySchema,
};
export type {
  RarityValibot,
};
