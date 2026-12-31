// The choice under the pointer is tried on in the place of the hidden line.
import type { Mod } from './sim/index.ts';

import { shallowRef } from 'vue';

export function useAbyssPeek() {
  const peeked = shallowRef<Mod>();
  const shown = (mod: Mod) => mod.hidden && peeked.value ? peeked.value : mod;

  return { peeked, shown };
}
