// Import-only candidates: observed tiers and flexible alloy sides do not change crafting odds.
import type { Base, CraftData, PoolMod } from './data.ts';

import { fits } from './data.ts';
import { shapeOf } from './paste-blocks.ts';
import { guaranteedEffect, isAlloy } from './guaranteed-families.ts';

type Part = { shape: string, spans: [number, number][] };

export function partsOf(mod: { text: string }): Part[] {
  return mod.text.split('\n').map(line => ({
    shape: shapeOf(line),
    spans: [...line.matchAll(/\((-?\d+(?:\.\d+)?)[—–-](-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/gu)].map(([whole, low, high]): [number, number] => low === undefined ? [Number(whole), Number(whole)] : [Number(low), Number(high)]),
  }));
}

export type Candidate = { mod: PoolMod & { crafted?: boolean }, flexible?: boolean, parts: Part[] };

export function pasteCandidates(data: CraftData, base: Base, level: number): Candidate[] {
  // Import describes an existing item, not what can spawn on a fresh base. Forgemarks
  // and other upgrades can leave a tier above ilvl. Prefer the natural tier without
  // changing the simulator's roll pool or claiming to know how the item was made.
  const rolls = data.mods.filter(mod => (mod.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0);
  const grown = ['Ring', 'Amulet', 'Belt'].includes(base.cls) ? data.grown.filter(mod => mod.level <= level).map(mod => ({ ...mod, spawn: [] })) : [];
  const pool: Candidate[] = [...rolls.sort((a, b) => Number(a.level > level) - Number(b.level > level) || Number(a.abyss ?? false) - Number(b.abyss ?? false) || b.level - a.level), ...grown.sort((a, b) => b.level - a.level)].map(mod => ({ mod, parts: partsOf(mod) }));

  // A two-line alloy is one modifier, even when its second stat also rolls alone.
  // Flexible alloys inherit the replaced side; consider both, respecting remaining slots.
  for (const effect of data.essences.flatMap(essence => {
    const checked = isAlloy(essence.name) ? guaranteedEffect(essence, base.cls) : undefined;

    return checked ? [checked] : essence.effects.filter(effect => fits(effect.on, base.cls));
  })) {
    for (const affix of effect.affix === null ? ['p', 's'] as const : [effect.affix]) {
      const mod = { ...effect, affix, level: 0, spawn: [], crafted: true };
      pool.push({ mod, flexible: effect.affix === null, parts: partsOf(mod) });
    }
  }

  return pool;
}
