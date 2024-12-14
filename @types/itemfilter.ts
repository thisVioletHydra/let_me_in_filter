type State =
  | 'Show'
  | 'Hide'
  | 'Minimal'
  | 'Continue';

type Class =
  | 'Skill Gem'
  | 'Support gem'
  | 'Relics'
  | 'Stackable Currency'
  | 'Tablet'
  | 'Jewel'
  | 'Belt'
  | 'Ring'
  | 'Amulet'
  | 'Charm'
  | 'Currency';

type Rarity =
  | 'Normal'
  | 'Rare'
  | 'Magic'
  | 'Unique';

type BaseColor =
  | 'Red'
  | 'Green'
  | 'Blue'
  | 'Brown'
  | 'White'
  | 'Yellow'
  | 'Cyan'
  | 'Grey'
  | 'Orange'
  | 'Pink'
  | 'Purple';

type BaseIcon =
  | 'Circle'
  | 'Diamond'
  | 'Hexagon'
  | 'Square'
  | 'Star'
  | 'Triangle'
  | 'Cross'
  | 'Moon'
  | 'Raindrop'
  | 'Kite'
  | 'Pentagon'
  | 'UpsideDownHouse';

  type MapSize =
    | 'Small'
    | 'Normal'
    | 'Large';

export type { BaseColor, BaseIcon, Class, MapSize, Rarity, State };
