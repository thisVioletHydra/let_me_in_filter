export type CurrencyResponse = {
  id: string
  complexity: null
  result: {
    [x: string]: {
      id: string
      item: null
      listing: Listing
    }
  }
  total: number
};

export interface Listing {
  indexed: string
  account: Account
  offers: Offer[]
  whisper: string
  whisper_token: string
}

export interface Account {
  name: string
  online: Online
  lastCharacterName: string
  language: string
  realm: string
}

export interface Online {
  league: string
}

export interface Offer {
  exchange: Exchange
  item: Item
}

export interface DbOffer {
  _id: number
  date: string
  exchange_currency: string
  exchange_amount: number
  exchange_whisper: string
  item_currency: string
  item_amount: number
  item_stock: number
  item_id: string
  item_whisper: string
}

// Our exchange subject. exalted
export interface Exchange {
  currency: string
  amount: number
  whisper: string
}

// Exchangeable subject. In our case it must be a subject for which we are exchanging
export interface Item {
  currency: string
  amount: number
  stock: number
  id: string
  whisper: string
}
