// The choice under the pointer is tried on in the place of the hidden line.
import { shallowRef } from 'vue';

import type { Mod } from './sim/index.ts';

export function useAbyssPeek() {
  const peeked = shallowRef<Mod>();
  const shown = (mod: Mod) => mod.hidden && peeked.value ? peeked.value : mod;

  return { peeked, shown };
}
