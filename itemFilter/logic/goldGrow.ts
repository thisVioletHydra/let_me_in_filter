import type { ValidObject } from '../schema/BaseRule.schema';
import { tierList } from './tierList';

async function goldGrow(): Promise<ValidObject[]> {
  const goldTier = {
    SS: 5000,
    S: 4000,
    A: 3000,
    B: 2000,
    C: 1000,
    D: 600,
    E: 300,
    F: 1,
  } as const;

  return new Promise((resolve) => {
    return resolve(
      tierList.map((f): ValidObject => ({
        state: 'Show',
        class: 'Stackable Currency',
        fontSize: f,
        type: ['Gold'],
        stackSize: `>= ${goldTier[f]}`,
        text: 'rgba(250, 200, 0, 255)',
        border: 'rgba(0, 0, 0, 0)',
        background: 'rgba(0, 0, 0, 0)',
      })),
    );
  });
}

export { goldGrow };
