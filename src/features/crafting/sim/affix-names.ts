import type { CraftData, PoolMod } from './data.ts';

import { affixKey, affixPoolSignature } from './affix-identity.ts';

import names from '../data/craft-affixes.json' with { type: 'json' };
import source from '../data/craft-sim.json' with { type: 'json' };

let saved: Map<string, string> | undefined;

function indexed(): Map<string, string> {
  const pool = (source as unknown as CraftData).mods;
  const map = new Map<string, string>();
  if (pool.length !== names.names.length || affixPoolSignature(pool) !== names.poolSignature)
    return map;

  for (const [index, mod] of pool.entries()) {
    const key = affixKey(mod);
    const name = names.names[index] ?? '';
    // A conflicting exact identity is ambiguous and cannot be used to infer rarity.
    map.set(key, map.has(key) && map.get(key) !== name ? '' : name);
  }

  return map;
}

export function affixName(mod: PoolMod): string {
  saved ??= indexed();

  return saved.get(affixKey(mod)) ?? '';
}
