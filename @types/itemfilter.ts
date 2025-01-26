import type { ManifestBaseType } from './manifest.baseType';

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

type CurrencyOther =
  | 'Scroll of Wisdom';

type CurrencyMirror =
  | 'Mirror of Kalandra';

type CurrencyGold =
  | 'Gold';

type LeagueExpedition =
| 'Exotic Coinage';

type LeagueBreach =
  | 'Breachstone'
  | 'Breach Splinter';

type League =
  | LeagueExpedition
  | LeagueBreach;

type CustomeItems =
  | 'Stellar Amulet'
  | 'Heavy Belt';

type CurrencyRune =
  | 'Stone Rune';

type BaseType =
  | ManifestBaseType
  | CustomeItems
  | League
  | CurrencyRune
  | CurrencyGold
  | CurrencyJeweller
  | CurrencyQuality
  | CurrencyShard
  | CurrencyOrb
  | CurrencyMirror
  | CurrencyOther;

type State =
  | 'Show'
  | 'Hide'
  | 'Minimal'
  | 'Continue';

type ArmourType =
  | 'Helmets'
  | 'Body Armours'
  | 'Boots'
  | 'Gloves';

type Books =
  | 'Expedition Logbooks'
  | 'Trial Coins'
  | 'Inscribed Ultimatum';

type Class =
  | 'Any'
  | Books
  | ArmourType
  | 'Skill Gem'
  | 'Breachstones'
  | 'Bows'
  | 'Wands'
  | 'Support gem'
  | 'Relics'
  | 'Stackable Currency'
  | 'Tablet'
  | 'Jewel'
  | 'Belt'
  | 'Ring'
  | 'Amulet'
  | 'Charm'
  | 'Map Fragments'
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

export type { ArmourType, BaseColor, BaseIcon, BaseType, Books, Class, MapSize, Rarity, State, TierList };
