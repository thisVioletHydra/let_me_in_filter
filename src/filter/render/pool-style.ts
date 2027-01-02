import type { MarketTier } from '#market/tiers.ts';

import { tiers } from '#market/tiers.ts';

type Color = readonly [number, number, number];
type Palette = { lights: Color, shadow: Color, beam: string, shape: string };

const ice = { lights: [80, 210, 245], shadow: [10, 24, 56], beam: 'Cyan', shape: 'Triangle' } as const;
const green = { lights: [117, 233, 150], shadow: [8, 36, 28], beam: 'Green', shape: 'Kite' } as const;
const violet = { lights: [199, 127, 255], shadow: [35, 16, 58], beam: 'Purple', shape: 'Circle' } as const;
const crimson = { lights: [255, 118, 104], shadow: [66, 10, 18], beam: 'Red', shape: 'Diamond' } as const;

const expedition = { lights: [144, 196, 255], shadow: [13, 27, 56], beam: 'Blue', shape: 'Square' } as const;
const ritual = { lights: [255, 154, 140], shadow: [67, 21, 27], beam: 'Red', shape: 'Circle' } as const;

const palettes = new Map<string, Palette>([
  ['Forgemarks', crimson],
  ['Verisium', { ...expedition, lights: [100, 186, 255], shadow: [8, 27, 54], shape: 'Kite' }],
  ['SkillGems', ice],
  ['SpiritGems', { lights: [91, 204, 225], shadow: [10, 24, 56], beam: 'Blue', shape: 'Triangle' }],
  ['SupportGems', green],
  ['LineageSupportGems', violet],
  ['Ritual', ritual],
  ['Abyss', { lights: [167, 235, 105], shadow: [22, 38, 12], beam: 'Green', shape: 'Hexagon' }],
  ['Essences', { lights: [113, 169, 255], shadow: [16, 28, 68], beam: 'Blue', shape: 'Diamond' }],
  ['Breach', { lights: [255, 158, 202], shadow: [64, 20, 51], beam: 'Pink', shape: 'Cross' }],
  ['Delirium', { lights: [210, 211, 212], shadow: [23, 24, 25], beam: 'Blue', shape: 'Moon' }],
  ['Expedition', expedition],
  ['Runes', { ...expedition, shape: 'Pentagon' }],
  ['NamedRunes', { lights: [202, 153, 255], shadow: [37, 17, 76], beam: 'Purple', shape: 'Pentagon' }],
  ['AncientRunes', { lights: [163, 168, 255], shadow: [21, 22, 61], beam: 'Purple', shape: 'Pentagon' }],
  ['SoulCores', { lights: [255, 96, 88], shadow: [58, 8, 14], beam: 'Red', shape: 'Hexagon' }],
  ['Idols', { lights: [196, 150, 255], shadow: [34, 18, 58], beam: 'Purple', shape: 'Pentagon' }],
  ['Fragments', { lights: [226, 206, 160], shadow: [36, 30, 22], beam: 'Yellow', shape: 'Square' }],
  ['Ultimatum', { lights: [200, 188, 162], shadow: [24, 28, 31], beam: 'Grey', shape: 'Hexagon' }],
  ['Pinnacle', { lights: [255, 205, 123], shadow: [57, 35, 15], beam: 'Orange', shape: 'Square' }],
  ['Reliquary', { lights: [255, 224, 138], shadow: [45, 32, 15], beam: 'Yellow', shape: 'Diamond' }],
  ['Conquerors', { lights: [255, 119, 117], shadow: [57, 12, 18], beam: 'Red', shape: 'Hexagon' }],
  ['ForgeIron', { lights: [255, 150, 116], shadow: [63, 18, 16], beam: 'Red', shape: 'Diamond' }],
  ['ForgeGold', { lights: [255, 215, 113], shadow: [77, 32, 9], beam: 'Orange', shape: 'Diamond' }],
]);

// Visual families follow the trade tabs without moving quotes between pricing pools.
export function styleFamily(pool: string, name: string): string {
  if (pool === 'Runes') {
    if (name.includes("'s Rune") || name.includes("' Rune"))
      return 'NamedRunes';

    if (/^(?:Ancient Rune|Rune of |Greater Rune of )/u.test(name))
      return 'AncientRunes';
  }

  if (pool === 'Ritual' && name.endsWith("'s Saga"))
    return 'Expedition';

  if (pool === 'Fragments') {
    if (name.includes('Reliquary Key'))
      return 'Reliquary';

    if (name.includes('Triskelion'))
      return 'Expedition';

    if (name.startsWith("Sevira's ") || name === 'Mark of Silas')
      return 'Conquerors';

    if (name.endsWith(' Fate'))
      return 'Ultimatum';

    if (/Crisis Fragment$|^Origin |^Call of the Shadows$/u.test(name))
      return 'Pinnacle';
  }

  if (pool === 'Forgemarks') {
    if (name.endsWith(' Gold'))
      return 'ForgeGold';

    if (/ (?:Iron|Hide)$/u.test(name))
      return 'ForgeIron';
  }

  return pool;
}

export function paletteFor(pool: string) {
  return palettes.get(pool);
}

function mix(from: Color, to: Color, amount: number): string {
  return from.map((value, channel) => Math.round(value + (to[channel] - value) * amount)).join(' ');
}

export const uncutGemColors = [
  'SetTextColor 78 222 235 255',
  'SetBorderColor 91 204 225 255',
  'SetBackgroundColor 6 13 22 248',
];

export function poolActions(pool: string, tier: MarketTier): string[] {
  const { lights, shadow, beam, shape } = palettes.get(pool) ?? ice;
  const rank = tiers.findIndex(([code]) => code === tier);
  const strength = (tiers.length - 1 - rank) / (tiers.length - 1);
  const backgroundLight: Color = pool === 'Forgemarks' ? [222, 26, 41] : lights;
  const borderStrength = pool === 'Forgemarks' || pool === 'Verisium' ? 0.62 : 0.37;
  const showMarker = rank <= 5 || pool === 'Verisium';
  const sound = [6, 6, 3, 2, 2][rank];
  const volume = [200, 180, 120, 85, 55][rank];

  const colors = [
    `SetTextColor ${mix(lights, [255, 255, 255], 0.25 + strength * 0.58)} 255`,
    `SetBorderColor ${mix(shadow, lights, borderStrength + strength * (1 - borderStrength))} 255`,
    `SetBackgroundColor ${mix(shadow, backgroundLight, strength * 0.30)} 244`,
  ];

  return [
    'SetFontSize 36',
    ...colors,
    ...(showMarker ? [`MinimapIcon ${rank <= 1 ? 0 : rank <= 3 ? 1 : 2} ${beam} ${rank <= 1 && pool !== 'Verisium' ? 'Star' : shape}`] : []),
    ...(rank <= 3 ? [`PlayEffect ${beam} Temp`] : []),
    ...(sound === undefined ? [] : [`PlayAlertSound ${sound} ${volume}`]),
  ];
}

// The game's Corrupted Essences are pink, unless priced into the S series, which outranks every family look.
export const corruptedEssences = [
  'Essence of Delirium',
  'Essence of Horror',
  'Essence of Hysteria',
  'Essence of Insanity',
  'Essence of the Abyss',
  'Essence of the Breach',
  'Essence of the Sanguar',
  'Bloodbound Essence',
];

// Ordinary essences share one blue look at any price below the S series.
export const essenceActions = [
  'SetFontSize 36',
  'SetTextColor 0 5 161 255',
  'SetBorderColor 255 255 255 255',
  'SetBackgroundColor 160 202 255 244',
  'PlayEffect Blue',
  'MinimapIcon 0 Blue Star',
];

export const corruptedEssenceActions = [
  'SetFontSize 36',
  'SetTextColor 139 0 0 255',
  'SetBorderColor 230 217 232 255',
  'SetBackgroundColor 255 170 240 244',
  'PlayEffect Red',
  'MinimapIcon 0 Red Star',
];

// Expedition Logbooks wear the look the owner had in the first game, at any price and area level.
export const logbookActions = [
  'SetFontSize 43',
  'SetTextColor 0 0 0 255',
  'SetBorderColor 150 255 110 255',
  'SetBackgroundColor 200 255 195 210',
  'PlayAlertSound 10 100',
  'PlayEffect Green',
  'MinimapIcon 1 Green UpsideDownHouse',
];

export function skillGemActions(level: number): string[] {
  if (level >= 20) {
    return [
      'SetFontSize 36',
      ...uncutGemColors,
      'MinimapIcon 0 Red Star',
      'PlayEffect Red Temp',
      'PlayAlertSound 6 160',
    ];
  }

  return [
    'SetFontSize 36',
    ...uncutGemColors,
    ...(level >= 14 ? [`MinimapIcon ${level === 19 ? 1 : 2} Cyan Triangle`] : []),
    ...(level === 19 ? ['PlayAlertSound 3 100', 'PlayEffect Cyan Temp'] : []),
  ];
}
