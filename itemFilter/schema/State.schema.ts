import type { State } from '../../@types/itemfilter';
import { picklist } from 'valibot';

// Массив возможных значений состояния
const list: State[] = ['Show', 'Hide', 'Minimal', 'Continue'];

// Схема валидации для состояния
const StateSchema = picklist(list);

// Тип для состояния
type StateValibot = typeof list[number];
// Function to map state to the corresponding line
function mapState(state: string): string {
  return `${state}`;
}
export {
  mapState,
  StateSchema,
};
export type {
  StateValibot,
};
