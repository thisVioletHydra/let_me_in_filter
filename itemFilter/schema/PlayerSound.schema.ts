import type { BaseColor } from '../../@types/itemfilter';
import { maxValue, minValue, number, picklist, pipe, union } from 'valibot';

// Массив возможных значений цвета
type Range1To26 = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26;

const list: Range1To26[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26];

// Схема валидации для цвета
const PlayerSoundSchema = picklist(list);

// Тип для объекта PlayEffect
type PlayerSoundValibot = typeof list[number];

function mapPlayerSound(enter?: number): string | undefined {
  if (typeof enter !== 'number' || enter < 1 || enter > 26) {
    return undefined;
  }

  return `PlayAlertSound ${enter} 100`;
}

export {
  mapPlayerSound,
  PlayerSoundSchema,
};
export type {
  PlayerSoundValibot,
};
