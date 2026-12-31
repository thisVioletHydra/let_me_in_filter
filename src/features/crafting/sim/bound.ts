// Socket-bound augments stay in their socket for good.
const bound = new Set([
  'Atziri\'s Soul Core of Devotion',
  'Atziri\'s Soul Core of Vitality',
  'Atziri\'s Soul Core of Alacrity',
  'Atziri\'s Soul Core of Inoculation',
  'Raven-Touched Shard',
  'Vorana\'s Carnage',
  'Medved\'s Tending',
  'Cadigan\'s Epiphany',
  'Kolr\'s Hunt',
  'Katla\'s Gloom',
  'Uhtred\'s Sidereus',
  'Passion of Aldur',
  'Breath of Aldur',
  'Ire of Aldur',
  'Betrayal of Aldur',
  'Thrud\'s Might',
  'Serle\'s Triumph',
  'Astrid\'s Creativity',
]);

export const isBound = (name: string) => bound.has(name) || name.startsWith('Legacy of ');
