import type { BaseType } from '../../@types/itemfilter';
import { array, checkItems, picklist, pipe, union } from 'valibot';

// Массив возможных значений редкости
const list: (BaseType | string)[] = [
  'Arcanist\'s Etcher',
  'Chaos Orb',
  'Regal Shard',
];

// Схема валидации для массивов значений
const BaseTypeSchema = pipe(
  union([array(picklist(list))]),
  checkItems(
    (item, index, array) => array.indexOf(item) === index,
    'Duplicate items are not allowed.',
  ),
);

// Тип для редкости
type BaseTypeValibot = (BaseType | string)[];

// Utility type to enforce unique values in an array
type UniqueArray<T> = T extends any ? (T extends infer U ? (U extends T ? never : U) : never)[] : never;

// Apply the unique array type to BaseType
type UniqueBaseTypeArray = UniqueArray<BaseTypeValibot>;

function mapType(enter?: (BaseType | string)[]): string | undefined {
  if (!Array.isArray(enter))
    return undefined;

  return `BaseType "${enter.join('" "')}"`;
}

export {
  BaseTypeSchema,
  mapType,
};
export type {
  BaseTypeValibot,
  UniqueBaseTypeArray,
};
