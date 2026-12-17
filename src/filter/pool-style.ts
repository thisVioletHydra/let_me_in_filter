import type { MarketTier } from '#market/tiers';

import { tiers } from '#market/tiers';

type Color = readonly [number, number, number];
type Palette = { lights: Color, shadow: Color, beam: string, shape: string };

const ice = { lights: [80, 210, 245], shadow: [10, 24, 56], beam: 'Cyan', shape: 'Triangle' } as const;
const green = { lights: [117, 233, 150], shadow: [8, 36, 28], beam: 'Green', shape: 'Kite' } as const;
const violet = { lights: [199, 127, 255], shadow: [35, 16, 58], beam: 'Purple', shape: 'Circle' } as const;
const crimson = { lights: [255, 190, 86], shadow: [77, 17, 26], beam: 'Red', shape: 'Diamond' } as const;

const palettes = new Map<string, Palette>([
  ['Currency', { lights: [255, 226, 147], shadow: [51, 36, 13], beam: 'Yellow', shape: 'Circle' }],
  ['Crafting', { lights: [201, 184, 255], shadow: [37, 26, 64], beam: 'Purple', shape: 'Diamond' }],
  ['Quality', { lights: [152, 222, 255], shadow: [12, 43, 65], beam: 'Cyan', shape: 'Triangle' }],
  ['Sockets', { lights: [126, 231, 201], shadow: [9, 47, 44], beam: 'Green', shape: 'Hexagon' }],
  ['Vaal', { lights: [255, 147, 129], shadow: [69, 14, 24], beam: 'Red', shape: 'Kite' }],
  ['Shards', { lights: [207, 208, 222], shadow: [34, 35, 46], beam: 'Grey', shape: 'Square' }],
  ['Keys', { lights: [255, 182, 99], shadow: [62, 32, 13], beam: 'Orange', shape: 'Pentagon' }],
  ['Forgemarks', crimson],
  ['Verisium', { lights: [133, 248, 107], shadow: [8, 68, 48], beam: 'Green', shape: 'Kite' }],
  ['SkillGems', ice],
  ['SpiritGems', { lights: [163, 195, 255], shadow: [24, 25, 60], beam: 'Blue', shape: 'Triangle' }],
  ['SupportGems', green],
  ['LineageSupportGems', violet],
  ['Ritual', { lights: [255, 154, 140], shadow: [67, 21, 27], beam: 'Red', shape: 'Circle' }],
  ['Abyss', { lights: [167, 235, 105], shadow: [22, 38, 12], beam: 'Green', shape: 'Hexagon' }],
  ['Essences', { lights: [113, 169, 255], shadow: [16, 28, 68], beam: 'Blue', shape: 'Diamond' }],
  ['Breach', { lights: [255, 158, 202], shadow: [64, 20, 51], beam: 'Pink', shape: 'Cross' }],
  ['Delirium', { lights: [155, 213, 245], shadow: [18, 39, 56], beam: 'Blue', shape: 'Moon' }],
  ['Expedition', { lights: [205, 191, 255], shadow: [36, 31, 59], beam: 'Purple', shape: 'Square' }],
  ['Runes', { lights: [252, 164, 105], shadow: [51, 24, 15], beam: 'Orange', shape: 'Pentagon' }],
  ['SoulCores', { lights: [252, 132, 119], shadow: [49, 19, 26], beam: 'Red', shape: 'Hexagon' }],
  ['Idols', { lights: [241, 211, 123], shadow: [48, 34, 17], beam: 'Yellow', shape: 'Pentagon' }],
  ['Fragments', { lights: [176, 179, 255], shadow: [27, 27, 53], beam: 'Purple', shape: 'Square' }],
]);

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
  const showMarker = rank <= 4 || pool === 'Verisium';
  const sound = [6, 3, 2, 2][rank];
  const volume = [180, 120, 85, 55][rank];

  const colors = [
    `SetTextColor ${mix(lights, [255, 255, 255], 0.25 + strength * 0.58)} 255`,
    `SetBorderColor ${mix(shadow, lights, borderStrength + strength * (1 - borderStrength))} 255`,
    `SetBackgroundColor ${mix(shadow, backgroundLight, strength * 0.30)} 244`,
  ];
  if (pool === 'Runes')
    colors.length = 0;

  return [
    'SetFontSize 36',
    ...colors,
    ...(showMarker ? [`MinimapIcon ${rank === 0 ? 0 : rank <= 2 ? 1 : 2} ${beam} ${rank === 0 && pool !== 'Verisium' ? 'Star' : shape}`] : []),
    ...(rank <= 2 ? [`PlayEffect ${beam} Temp`] : []),
    ...(sound === undefined ? [] : [`PlayAlertSound ${sound} ${volume}`]),
  ];
}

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
