import type { BaseColor, BaseIcon, MapSize } from '../../@types/itemfilter';
import { z } from 'zod';

const Size: readonly [MapSize, ...MapSize[]] = [
  'Small',
  'Normal',
  'Large',
];

const Color: readonly [BaseColor, ...BaseColor[]] = [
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

const Icon: readonly [BaseIcon, ...BaseIcon[]] = [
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
];

const MapSizeZod = z.enum(Size);
const MapColorZod = z.enum(Color);
const MapShapeZod = z.enum(Icon);

const MinimapIcon = z.object({
  size: MapSizeZod,
  color: MapColorZod,
  icon: MapShapeZod,
});

  type Minimap = z.infer<typeof MinimapIcon>;

export type{
  Minimap,
};
export {
  MinimapIcon,
};
