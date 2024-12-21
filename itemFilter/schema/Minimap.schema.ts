import type { BaseColor, BaseIcon, MapSize } from '../../@types/itemfilter';
import { array, object, optional, picklist, tuple, union } from 'valibot';

// Массивы возможных значений
const Size: MapSize[] = [
  'Small',
  'Normal',
  'Large',
  'None',
];

const Color: BaseColor[] = [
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

const Icon: BaseIcon[] = [
  'Circle',
  'Diamond',
  'Hexagon',
  'Square',
  'Star',
  'Triangle',
  'Cross',
  'Moon',
  'Raindrop',
  'Kite',
  'Pentagon',
  'UpsideDownHouse',
  'None',
];

// Схема валидации для объекта Minimap
const IconSchema = picklist(Icon);
const ColorSchema = picklist(Color);
const SizeSchema = picklist(Size);

const OptionalSizeSchema = optional(SizeSchema);

const MinimapSchema = union([
  tuple([IconSchema, ColorSchema]),
  tuple([IconSchema, ColorSchema, SizeSchema]),
]);

// Тип для объекта Minimap
type MinimapValibot = typeof MinimapSchema;

export {
  MinimapSchema,
};
export type {
  MinimapValibot,
};
