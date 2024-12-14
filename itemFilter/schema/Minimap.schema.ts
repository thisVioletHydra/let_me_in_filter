import type { BaseColor, BaseIcon, MapSize } from '../../@types/itemfilter';
import { object, picklist } from 'valibot';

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

// Схемы валидации для перечислений
const MapSizeSchema = picklist(Size);
const MapColorSchema = picklist(Color);
const MapShapeSchema = picklist(Icon);

// Схема валидации для объекта Minimap
const MinimapSchema = object({
  size: MapSizeSchema,
  color: MapColorSchema,
  icon: MapShapeSchema,
});

// Тип для объекта Minimap
type MinimapValibot = typeof MinimapSchema;

export {
  MinimapSchema,
};
export type {
  MinimapValibot,
};
