import type { ValidObject } from '../schema/BaseRule.schema';

export function books() {
  return [
    {
      state: 'Show',
      class: 'Expedition Logbooks',
      type: ['Expedition Logbook'],
      text: 'rgba(255, 255, 255, 1)',
      border: 'rgba(37, 214, 127, 1)',
      background: 'rgba(0, 56, 24, 1)',
      fontSize: 'D',
      playerSound: 2,
      playerEffect: 'Green',
      minimap: ['Pentagon', 'Green', 'Small'],
    },
    {
      state: 'Show',
      class: 'Trial Coins',
      type: ['Djinn Barya'],
      text: 'rgba(255, 255, 255, 1)',
      border: 'rgba(37, 214, 127, 1)',
      background: 'rgba(0, 56, 24, 1)',
      fontSize: 'D',
      playerSound: 2,
      playerEffect: 'Green',
      minimap: ['Pentagon', 'Green', 'Small'],
    },
    {
      state: 'Show',
      class: 'Inscribed Ultimatum',
      type: ['Inscribed Ultimatum'],
      text: 'rgba(255, 255, 255, 1)',
      border: 'rgba(37, 214, 127, 1)',
      background: 'rgba(0, 56, 24, 1)',
      fontSize: 'D',
      playerSound: 2,
      playerEffect: 'Green',
      minimap: ['Pentagon', 'Green', 'Small'],
    },
  ] as ValidObject[];
}
