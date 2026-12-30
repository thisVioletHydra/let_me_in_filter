export type Sieve = {
  goal: string
  junk: string
  badge: string
  cards: { kind: 'keep' | 'sell' | 'trash', title: string, why: string, mods: string[][] }[]
};
