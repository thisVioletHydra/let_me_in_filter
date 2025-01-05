import type { PathLike } from 'node:fs';

export type CurrencyName =
  | 'Transmutation Shard'
  | 'Regal Shard'
  | 'Artificer\'s Shard'
  | 'Scroll of Wisdom'
  | 'Orb of Transmutation'
  | 'Orb of Augmentation'
  | 'Orb of Chance'
  | 'Orb of Alchemy'
  | 'Chaos Orb'
  | 'Vaal Orb'
  | 'Regal Orb'
  | 'Exalted Orb'
  | 'Divine Orb'
  | 'Orb of Annulment'
  | 'Artificer\'s Orb'
  | 'Mirror of Kalandra'
  | 'Armourer\'s Scrap'
  | 'Blacksmith\'s Whetstone'
  | 'Arcanist\'s Etcher'
  | 'Glassblower\'s Bauble'
  | 'Gemcutter\'s Prism';

export type CurrencyID =
  | 'transmutation-shard'
  | 'regal-shard'
  | 'artificers-shard'
  | 'wisdom'
  | 'transmute'
  | 'aug'
  | 'chance'
  | 'alch'
  | 'chaos'
  | 'vaal'
  | 'regal'
  | 'exalted'
  | 'divine'
  | 'annul'
  | 'artificers'
  | 'mirror'
  | 'scrap'
  | 'whetstone'
  | 'etcher'
  | 'bauble'
  | 'gcp';

const currencyMap: Record<CurrencyID, CurrencyName> = {
  'transmutation-shard': 'Transmutation Shard',
  'regal-shard': 'Regal Shard',
  'artificers-shard': 'Artificer\'s Shard',
  'wisdom': 'Scroll of Wisdom',
  'transmute': 'Orb of Transmutation',
  'aug': 'Orb of Augmentation',
  'chance': 'Orb of Chance',
  'alch': 'Orb of Alchemy',
  'chaos': 'Chaos Orb',
  'vaal': 'Vaal Orb',
  'regal': 'Regal Orb',
  'exalted': 'Exalted Orb',
  'divine': 'Divine Orb',
  'annul': 'Orb of Annulment',
  'artificers': 'Artificer\'s Orb',
  'mirror': 'Mirror of Kalandra',
  'scrap': 'Armourer\'s Scrap',
  'whetstone': 'Blacksmith\'s Whetstone',
  'etcher': 'Arcanist\'s Etcher',
  'bauble': 'Glassblower\'s Bauble',
  'gcp': 'Gemcutter\'s Prism',
};

export type Currency = {
  [K in CurrencyID]: {
    id: K
    name: (typeof currencyMap)[K]
    source: {
      picture: PathLike
    }
  };
}[CurrencyID];

// Пример использования
// const currency: Currency = {
//   id: 'aug',
//   name: 'Orb of Augmentation',
//   source: {
//     picture: '/path/to/aug.png',
//   },
// };

// console.log(currency);
