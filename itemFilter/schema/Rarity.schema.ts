import type { Rarity } from '../../@types/itemfilter';
import { array, checkItems, picklist, pipe, union } from 'valibot';

// Массив возможных значений редкости
const list: Rarity[] = ['Normal', 'Magic', 'Unique', 'Rare'];

// Схема валидации для редкости
const RaritySchema = pipe(
  array(picklist(list)),
  checkItems(
    (item, index, array) => array.indexOf(item) === index,
    'Duplicate items are not allowed.',
  ),
);

// Тип для редкости
type RarityValibot = typeof list[number] | (typeof list[number])[];

// Utility type to enforce unique values in an array
type UniqueArray<T> = T extends any ? (T extends infer U ? (U extends T ? never : U) : never)[] : never;

// Apply the unique array type to Rarity
type UniqueRarityArray = UniqueArray<RarityValibot>;

export {
  RaritySchema,
};
export type {
  RarityValibot,
  UniqueRarityArray,
};
