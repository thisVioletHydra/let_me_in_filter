type BaseType =
  | 'Chaos Orb'
  | 'Orb of Alchemy'
  | 'Orb of Alteration'
  | 'Orb of Augmentation'
  | 'Exalted Orb'
  | 'Orb of Transmutation'
  | 'Arcanist\'s Etcher'
  | 'Regal Shard';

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
  | 'None'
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
  | 'None'
  | 'Small'
  | 'Normal'
  | 'Large';

type TierList =
  | 'S'
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E';

export type { BaseColor, BaseIcon, BaseType, Class, MapSize, Rarity, State, TierList };
