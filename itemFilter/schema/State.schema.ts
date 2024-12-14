import type { State } from '../../@types/itemfilter';
import { z } from 'zod';

const list: readonly [State, ...State[]] = [
  'Show',
  'Hide',
  'Minimal',
  'Continue',
];

// Массив возможных значений состояния
const StateZod = z.enum(list);

type StateZodValues = z.infer<typeof StateZod>;

export {
  StateZod,
};
export type {
  State,
  StateZodValues,
};
