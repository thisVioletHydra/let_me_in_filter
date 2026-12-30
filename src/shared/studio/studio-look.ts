import type { Rule } from '#filter/core/studio.ts';

import { command } from '#filter/core/studio.ts';

export const gameColors = {
  Red: '#ea594d',
  Green: '#78cb8d',
  Blue: '#7b99ff',
  Brown: '#a87c55',
  White: '#fff0d4',
  Yellow: '#efbd58',
  Cyan: '#72dfe2',
  Grey: '#b7b9b8',
  Orange: '#ed9749',
  Pink: '#f174bd',
  Purple: '#a685ed',
};

export const gameIcons = {
  Circle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z',
  Diamond: 'M12 1 23 12 12 23 1 12Z',
  Hexagon: 'M6 2h12l5 10-5 10H6L1 12Z',
  Square: 'M2 2h20v20H2Z',
  Star: 'm12 1 3.3 7 7.7 1-5.6 5.4 1.3 7.6-6.7-3.6-6.7 3.6 1.3-7.6L1 9l7.7-1Z',
  Triangle: 'M12 2 23 22H1Z',
  Cross: 'M8 2h8v6h6v8h-6v6H8v-6H2V8h6Z',
  Moon: 'M14 2a10 10 0 1 0 8 14A9 9 0 0 1 14 2Z',
  Raindrop: 'M12 1C10 6 4 11 4 16a8 7 0 0 0 16 0C20 11 14 6 12 1Z',
  Kite: 'M12 1 21 9 12 23 3 9Z',
  Pentagon: 'M12 1 23 9 19 22H5L1 9Z',
  UpsideDownHouse: 'M3 2h18v12l-9 9-9-9Z',
};

export const minimapSizes = [
  { id: '0', label: 'крупный', pixels: 24 },
  { id: '1', label: 'средний', pixels: 19 },
  { id: '2', label: 'мелкий', pixels: 14 },
];

export const colorFields = [
  { key: 'SetTextColor', title: 'Текст', defaults: '235 220 177 255' },
  { key: 'SetBorderColor', title: 'Рамка', defaults: '128 104 62 255' },
  { key: 'SetBackgroundColor', title: 'Фон', defaults: '28 26 20 244' },
];

// Without SetTextColor the game keeps the item's rarity colour; show the lowest rarity the rule matches.
const rarityColors = new Map([
  ['Normal', '200 200 200 255'],
  ['Magic', '136 136 255 255'],
  ['Rare', '255 255 119 255'],
]);

function rarityColor(rule: Rule): string | undefined {
  const [first = ''] = command(rule, 'Rarity').replace(/^[=<>!]+\s*/u, '').split(/\s+/u);

  return rarityColors.get(first);
}

export function rgb(rule: Rule, key: string): number[] {
  const field = colorFields.find((entry) => entry.key === key);
  const configured = command(rule, key);
  const fallback = key === 'SetTextColor' ? rarityColor(rule) ?? field?.defaults : field?.defaults;
  const value = configured === '' ? (fallback ?? '255 255 255 255') : configured;
  const [red = 255, green = 255, blue = 255, alpha = 255] = value.split(/\s+/u).map(Number);

  return [red, green, blue, alpha].map((channel) => Number.isFinite(channel) ? Math.max(0, Math.min(255, channel)) : 255);
}

export function hex(channels: number[]): string {
  return `#${channels.slice(0, 3).map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export function paint(channels: number[]): string {
  const [red, green, blue, alpha] = channels;

  return `rgb(${red} ${green} ${blue} / ${alpha / 255})`;
}

export function namedColor(name: string): string {
  const entry = Object.entries(gameColors).find(([key]) => key === name);

  return entry?.[1] ?? gameColors.Yellow;
}

export function marker(shape: string): string {
  const entry = Object.entries(gameIcons).find(([key]) => key === shape);

  return entry?.[1] ?? gameIcons.Diamond;
}

const currencySprites = import.meta.glob<string>('../../assets/currency/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

const currencySpriteNames = new Map([
  ['Divine Orb', 'CurrencyModValues'],
  ['Exalted Orb', 'CurrencyAddModToRare'],
  ['Chaos Orb', 'CurrencyRerollRare'],
  ['Vaal Orb', 'CurrencyVaal'],
  ['Orb of Annulment', 'AnnullOrb'],
  ['Mirror of Kalandra', 'CurrencyDuplicate'],
  ['Orb of Alchemy', 'CurrencyUpgradeToRare'],
  ['Orb of Augmentation', 'CurrencyAddModToMagic'],
  ['Orb of Transmutation', 'CurrencyUpgradeToMagic'],
  ['Orb of Chance', 'CurrencyUpgradeToUnique'],
  ['Regal Orb', 'CurrencyUpgradeMagicToRare'],
  ['Regal Shard', 'CurrencyUpgradeMagicToRareShard'],
  ['Transmutation Shard', 'CurrencyUpgradeToMagicShard'],
  ['Artificer\'s Orb', 'CurrencyAddEquipmentSocket'],
  ['Artificer\'s Shard', 'CurrencyAddEquipmentSocketShard'],
  ['Armourer\'s Scrap', 'CurrencyArmourQuality'],
  ['Blacksmith\'s Whetstone', 'CurrencyWeaponQuality'],
  ['Gemcutter\'s Prism', 'CurrencyGemQuality'],
  ['Glassblower\'s Bauble', 'CurrencyFlaskQuality'],
  ['Scroll of Wisdom', 'CurrencyIdentification'],
]);

export function groundSprite(name: string): string | undefined {
  const file = currencySpriteNames.get(name);

  return file === undefined ? undefined : currencySprites[`../assets/currency/${file}.webp`];
}

export function labelStyle(rule: Rule): Record<string, string> {
  return {
    color: paint(rgb(rule, 'SetTextColor')),
    borderColor: paint(rgb(rule, 'SetBorderColor')),
    backgroundColor: paint(rgb(rule, 'SetBackgroundColor')),
    fontSize: `${(Number(command(rule, 'SetFontSize')) || 32) * 0.6}px`,
  };
}
