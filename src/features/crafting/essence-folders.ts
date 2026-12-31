// The essences on the board stand in folders by what they give, the way the omens do. A row is one
// essence with its tiers, weakest first.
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
