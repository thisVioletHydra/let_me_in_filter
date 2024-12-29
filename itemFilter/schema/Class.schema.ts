import type { Class } from '../../@types/itemfilter';
import { array, checkItems, picklist, pipe, union } from 'valibot';

// Массив возможных значений редкости
const list: Class[] = ['Belt', 'Ring', 'Amulet', 'Charm', 'Stackable Currency'];

// Схема валидации для редкости
const ClassSchema = pipe(
  array(picklist(list)),
  checkItems(
    (item, index, array) => array.indexOf(item) === index,
    'Duplicate items are not allowed.',
  ),
);

// Тип для редкости
type ClassValibot = typeof list[number] | (typeof list[number])[];

// Utility type to enforce unique values in an array
type UniqueArray<T> = T extends any ? (T extends infer U ? (U extends T ? never : U) : never)[] : never;

// Apply the unique array type to Class
type UniqueClassArray = UniqueArray<ClassValibot>;
function mapClass(enter?: string[]): string | undefined {
  if (!Array.isArray(enter))
    return undefined;

  return `Class "${enter.join('" "')}"`;
}
export {
  ClassSchema,
  mapClass,
};
export type {
  ClassValibot,
  UniqueClassArray,
};
