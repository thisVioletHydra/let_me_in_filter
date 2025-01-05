import type { BaseColor, BaseIcon, MapSize } from '../../@types/itemfilter';
import { array, object, optional, picklist, tuple, union } from 'valibot';

// Массивы возможных значений
const Size: MapSize[] = [
  'Small',
  'Normal',
  'Large',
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
// Function to map minimap to the corresponding line
function mapMinimap(enter?: [BaseIcon, BaseColor] | [BaseIcon, BaseColor, MapSize]): string | undefined {
  if (!Array.isArray(enter))
    return undefined;

  const size = {
    Large: 0,
    Normal: 1,
    Small: 2,
  } satisfies Record<MapSize, number>;

  const iconSize = size[enter[2] || 'Small'];

  return `MinimapIcon ${iconSize} ${enter[1]} ${enter[0]}`;
}
export {
  mapMinimap,
  MinimapSchema,
};
export type {
  MinimapValibot,
};
