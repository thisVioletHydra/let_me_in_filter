type Response = {
  id: string
  complexity: null
  result: {
    [x: string]: {
      id: string
      item: null
      listing: Listing
    }
  }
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

export interface Exchange {
  currency: string
  amount: number
  whisper: string
}

export interface Item {
  currency: string
  amount: number
  stock: number
  id: string
  whisper: string
}
