import type { Component } from 'vue';

import { Box, Coins, Dices, Gem, Hexagon, Layers, Map, Package, Skull, Sparkles, Swords } from 'lucide-vue-next';

// A picture of what a tablet stat is about, matched on its English wording. The order matters.
const icons: [RegExp, Component][] = [
  [/boss/iu, Skull],
  [/gold/iu, Coins],
  [/waystone/iu, Map],
  [/random modifier/iu, Dices],
  [/crystal/iu, Hexagon],
  [/splinter|stack size/iu, Layers],
  [/chest/iu, Box],
  [/monster|pack/iu, Swords],
  [/rarity/iu, Gem],
  [/quantity/iu, Package],
];

export const statIcon = (stat: string): Component => icons.find(([pattern]) => pattern.test(stat))?.[1] ?? Sparkles;
