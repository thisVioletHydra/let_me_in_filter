// Current 1.0.1 glossary: https://poe2db.tw/us/Socket-bound_Augments
// GGG 1.0 patch makes the Legacy family socket-bound. This includes existing legacy items
// removed from new crafting; Aldur's Legacy itself is a destructive recipe, not an installed Legacy.
// Binding belongs to each occupant, never to all sockets of an item.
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

export const isBound = (name: string | null | undefined): boolean => typeof name === 'string' && (bound.has(name) || name.startsWith('Legacy of '));

export const boundNotice = 'Запечатанное гнездо: вставку нельзя удалить, заменить или извлечь.';
export const boundInserted = 'Вставлено навсегда: гнездо запечатано (Socket-bound).';
export const allBound = 'Все гнёзда запечатаны (Socket-bound). Заменить вставки нельзя.';
export const extractNotice = 'Orb of Extraction уничтожает предмет и возвращает только обычные, незапечатанные вставки.';
