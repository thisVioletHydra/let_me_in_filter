type CurrencyName =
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

export type Currency = {
  id: CurrencyID
  name: CurrencyName
  source: {
    picture: URL
  }
};
