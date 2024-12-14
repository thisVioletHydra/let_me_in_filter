import type { State } from '../../@types/itemfilter';
import { picklist } from 'valibot';

// Массив возможных значений состояния
const list: State[] = ['Show', 'Hide', 'Minimal', 'Continue'];

// Схема валидации для состояния
const StateSchema = picklist(list);

// Тип для состояния
type StateValibot = typeof list[number];

export {
  StateSchema,
};
export type {
  StateValibot,
};
