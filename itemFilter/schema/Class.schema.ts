import type { Class } from '../../@types/itemfilter';
import { array, checkItems, picklist, pipe, union } from 'valibot';

// Массив возможных значений редкости
const list: Class[] = ['Wands', 'Belt', 'Ring', 'Amulet', 'Charm', 'Stackable Currency', 'Map Fragments', 'Bows', 'Any'];

// Схема валидации для редкости
const ClassSchema = picklist(list);

// Тип для редкости
type ClassValibot = typeof list[number];

// Utility type to enforce unique values in an array
type UniqueArray<T> = T extends any ? (T extends infer U ? (U extends T ? never : U) : never)[] : never;

// Apply the unique array type to Class
type UniqueClassArray = UniqueArray<ClassValibot>;
function mapClass(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    throw new TypeError(`mapClass must be string, u get: ${typeof enter}`);

  if (enter.toLocaleLowerCase() === 'any') {
    return '';
  }

  return `Class "${enter}"`;
}
export {
  ClassSchema,
  mapClass,
};
export type {
  ClassValibot,
  UniqueClassArray,
};
