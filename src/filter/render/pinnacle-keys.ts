// The exchange groups these names as Fragments, but the game distinguishes Pinnacle Keys
// from quest variants and ordinary map fragments: https://poe2db.tw/Pinnacle_Keys
const pinnacleKeyNames = new Set([
  'Ancient Crisis Fragment',
  'Faded Crisis Fragment',
  'Weathered Crisis Fragment',
  'Primary Calamity Fragment',
  'Secondary Calamity Fragment',
  'Tertiary Calamity Fragment',
  'Origin Cradle',
  'Origin Spark',
  'Origin Core',
  'Call of the Shadows',
  "Sevira's First Signet",
  "Sevira's Second Signet",
  "Sevira's Third Signet",
]);

const pinnacleColors = [
  'SetTextColor 40 190 82 255',
  'SetBorderColor 32 165 60 255',
  'SetBackgroundColor 7 27 13 244',
];
const pinnacleClass = 'Class == "Pinnacle Keys"';
const pinnacleHeader = 'Show # Pinnacle keys';
export const pinnacleFallback = [
  pinnacleHeader,
  pinnacleClass,
  ...pinnacleColors,
  'PlayAlertSound 3 100',
  'PlayEffect Green',
  'MinimapIcon 2 Green Hexagon',
  'SetFontSize 36',
].join('\n');

function pinnacleActions(actions: string[]): string[] {
  const styled = actions.filter((line) => !/^Set(?:Text|Border|Background)Color /u.test(line)).map((line) => line
    .replace(/^PlayEffect \w+/u, 'PlayEffect Green')
    .replace(/^(MinimapIcon \d+) \w+/u, '$1 Green'));

  return [
    ...styled,
    ...pinnacleColors,
    ...(styled.some((line) => line.startsWith('PlayAlertSound ')) ? [] : ['PlayAlertSound 3 100']),
    ...(styled.some((line) => line.startsWith('PlayEffect ')) ? [] : ['PlayEffect Green Temp']),
    ...(styled.some((line) => line.startsWith('MinimapIcon ')) ? [] : ['MinimapIcon 2 Green Hexagon']),
  ];
}

// Price-tier keys retain their marker shape/size and alerts, with consistent quest green.
// The unaltered exchange rule remains available to any non-key class of the same name.
export function pinnacleRules(header: string, names: string[], actions: string[]): string[] {
  const keys = names.filter((name) => pinnacleKeyNames.has(name));
  if (keys.length === 0)
    return [];

  return [[header, pinnacleClass, `BaseType == ${keys.map((name) => `"${name}"`).join(' ')}`, ...pinnacleActions(actions)].join('\n')];
}

// The standalone origin uses the same class rule; generated filters hoist it above priced bases.
export function withoutPinnacleFallback(fallback: string): string {
  return fallback.split(/\r?\n\r?\n/u).filter((block) => block.split(/\r?\n/u, 1)[0] !== pinnacleHeader).join('\n\n');
}
