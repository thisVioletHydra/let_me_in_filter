import type { BaseColor } from '../../@types/itemfilter';
import { picklist } from 'valibot';

// Массив возможных значений цвета
const list: BaseColor[] = [
  'Red',
  'Green',
  'Blue',
  'Brown',
  'White',
  'Yellow',
  'Cyan',
  'Grey',
  'Orange',
  'Pink',
  'Purple',
];

// Схема валидации для цвета
const PlayerEffectSchema = picklist(list);

// Тип для объекта PlayEffect
type PlayerEffectValibot = typeof list[number];

export {
  PlayerEffectSchema,
};
export type {
  PlayerEffectValibot,
};
