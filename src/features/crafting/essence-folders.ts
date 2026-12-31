// Essences and quality currency stand on the board in folders by what they give, the way the omens do.
// A row of essences is one essence with its tiers, weakest first.
const meanings: [string, string[]][] = [
  ['Сопротивления', ['Insulation', 'Thawing', 'Grounding', 'Ruin']],
  ['Жизнь и мана', ['the Body', 'the Mind']],
  ['Атрибуты', ['the Infinite']],
  ['Защита', ['Enhancement']],
  ['Урон', ['Abrasion', 'Flames', 'Ice', 'Electricity', 'Sorcery']],
  ['Атака и чары', ['Battle', 'Haste', 'Seeking', 'Alacrity']],
  ['Находки и союзники', ['Opulence', 'Command']],
];
// Everything else is one of a kind.
const rest = 'Особые';

const family = (name: string) => name.replace(/^(?:Lesser |Greater |Perfect )?(?:Essence of )?/u, '');

export type Folder = { name: string, rows: string[][] };

// Takes the essences in the order of the shelf and keeps it inside a row.
export function essenceFolders(names: string[]): Folder[] {
  const rows = (wanted: string[]) => wanted.map(one => names.filter(name => family(name) === one)).filter(row => row.length > 0);
  const known = meanings.flatMap(([, families]) => families);
  const single = names.filter(name => !known.includes(family(name)));

  return [...meanings.map(([name, families]) => ({ name, rows: rows(families) })), { name: rest, rows: single.length > 0 ? [single] : [] }]
    .filter(folder => folder.rows.length > 0);
}

const qualities: [string, string[]][] = [
  ['Жизнь и мана', ['Flesh Catalyst', 'Neural Catalyst']],
  ['Защита', ['Carapace Catalyst']],
  ['Атрибуты', ['Adaptive Catalyst']],
  ['Стихии', ['Xoph\'s Catalyst', 'Tul\'s Catalyst', 'Esh\'s Catalyst']],
  ['Физ. и хаос', ['Uul-Netol\'s Catalyst', 'Chayula\'s Catalyst']],
  ['Атака и чары', ['Reaver Catalyst', 'Sibilant Catalyst', 'Skittering Catalyst']],
  ['Союзники', ['Necrotic Catalyst']],
];

// The catalysts by what they strengthen; whetstones, scraps and infusers only add quality.
export function qualityFolders(names: string[]): Folder[] {
  const known = qualities.flatMap(([, list]) => list);

  return [...qualities.map(([name, list]) => ({ name, rows: [list.filter(one => names.includes(one))] })), { name: 'Качество', rows: [names.filter(name => !known.includes(name))] }]
    .filter(folder => folder.rows[0]!.length > 0);
}
