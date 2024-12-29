import type { TierList } from '../../@types/itemfilter';
import type { ValidObject } from '../schema/BaseRule.schema';

const listExchange = {
  SS: {
    state: 'Show',
    fontSize: 'SS',
    text: 'rgba(255, 0, 255, 1)', // Fuchsia
    border: 'rgba(255, 0, 255, 1)', // Fuchsia
    background: 'rgba(255, 255, 255, 1)',
    playerSound: 6,
    playerEffect: 'Pink',
    minimap: ['Star', 'Pink', 'Large'],
  },
  S: {
    state: 'Show',
    fontSize: 'S',
    text: 'rgba(255, 44, 0, 1)', // Orange Red
    border: 'rgba(255, 44, 0, 1)', // Orange Red
    background: 'rgba(255, 255, 255, 1)',
    playerSound: 6,
    playerEffect: 'Red',
    minimap: ['Star', 'Red', 'Large'],
  },
  A: {
    state: 'Show',
    fontSize: 'A',
    text: 'rgba(255, 255, 255, 1)',
    border: 'rgba(255, 255, 255, 1)',
    background: 'rgba(240, 80, 35, 1)',
    playerSound: 1,
    playerEffect: 'Red',
    minimap: ['Circle', 'Red', 'Large'],
  },
  B: {
    state: 'Show',
    fontSize: 'B',
    text: 'rgba(0, 0, 0, 1)',
    border: 'rgba(0, 0, 0, 1)',
    background: 'rgba(240, 90, 35, 1)',
    playerSound: 2,
    playerEffect: 'Orange',
    minimap: ['Circle', 'Orange', 'Normal'],
  },
  C: {
    state: 'Show',
    fontSize: 'C',
    text: 'rgba(0, 0, 0, 1)',
    border: 'rgba(0, 0, 0, 1)',
    background: 'rgba(240, 150, 25, 1)',
    playerSound: 2,
    playerEffect: 'Yellow',
    minimap: ['Circle', 'Yellow', 'Small'],
  },
  D: {
    state: 'Show',
    fontSize: 'D',
    text: 'rgba(0, 0, 0, 1)',
    border: 'rgba(0, 0, 0, 1)',
    background: 'rgba(240, 180, 25, 1)',
    playerSound: 2,
    playerEffect: 'Yellow',
    minimap: ['Circle', 'Yellow', 'Small'],
  },
  E: {
    state: 'Show',
    fontSize: 'E',
    text: 'rgba(0, 0, 0, 1)',
    border: 'rgba(0, 0, 0, 1)',
    background: 'rgba(220, 180, 135, 1)',
    minimap: ['Circle', 'White', 'Small'],
  },
  F: {
    state: 'Show',
    fontSize: 'F',
    text: 'rgba(170, 158, 130, 1)',
    border: 'rgba(105, 101, 91, 1)',
    background: 'rgba(20, 20, 0, 1)',
  },
} satisfies Record<TierList, ValidObject>;

export { listExchange };
