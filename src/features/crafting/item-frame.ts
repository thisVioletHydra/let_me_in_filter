import type { Item } from './sim/index.ts';

// Only real item flags change the frame, never a selected currency or the last result message.
const priority = ['destroyed', 'mirrored', 'sanctified', 'corrupted'] as const;
export type FrameState = typeof priority[number];
export const itemFrameStates = (item: Item) => priority.filter(state => item[state]);

// Only a newly acquired state from an actual successful simulator action warrants a burst.
export function newFrameState(before: Item, after: Item): FrameState | undefined {
  return priority.find(state => after[state] && !before[state]);
}
