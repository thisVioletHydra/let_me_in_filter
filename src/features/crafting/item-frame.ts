import type { Item } from './sim/index.ts';

// Only real item flags change the frame, never a selected currency or the last result message.
const priority = ['destroyed', 'mirrored', 'sanctified', 'corrupted'] as const;
export type FrameState = typeof priority[number];
export const itemFrameStates = (item: Item) => priority.filter(state => item[state]);
