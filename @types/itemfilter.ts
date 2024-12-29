type CurrencyJeweller =
  | 'Lesser Jeweller\'s Orb'
  | 'Greater Jeweller\'s Orb'
  | 'Perfect Jeweller\'s Orb';

type CurrencyQuality =
  | 'Armourer\'s Scrap'
  | 'Blacksmith\'s Whetstone'
  | 'Arcanist\'s Etcher'
  | 'Glassblower\'s Bauble'
  | 'Gemcutter\'s Prism';

type CurrencyShard =
  | 'Transmutation Shard'
  | 'Regal Shard'
  | 'Artificer\'s Shard'
  | 'Chance Shard';

type CurrencyOrb =
  | 'Orb of Augmentation'
  | 'Orb of Transmutation'
  | 'Regal Orb'
  | 'Exalted Orb'
  | 'Chaos Orb'
  | 'Vaal Orb'
  | 'Orb of Alchemy'
  | 'Divine Orb'
  | 'Orb of Chance'
  | 'Orb of Annulment'
  | 'Artificer\'s Orb';

type CurrencyMirror =
  | 'Mirror of Kalandra';

type CurrencyGold =
  | 'Gold';

type LeagueBreach =
  | 'Breachstone'
  | 'Breach Splinter';

type League =
  | LeagueBreach;

type BaseType =
  | League
  | CurrencyGold
  | CurrencyJeweller
  | CurrencyQuality
  | CurrencyShard
  | CurrencyOrb
  | CurrencyMirror;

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
  | 'Small'
  | 'Normal'
  | 'Large';

type TierList =
  | 'SS'
  | 'S'
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F';

// type PlayerSound =
// | 0;

export type { BaseColor, BaseIcon, BaseType, Class, MapSize, Rarity, State, TierList };
