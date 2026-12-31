// Where each line of an item came from. A line keeps its origin through rerolls of its values, the bench
// and the Well of Souls. An empty list means nobody knows, and no picture is shown.
import type { Base, CraftData } from './data.ts';
import type { Item, Mod } from './item.ts';

import { forgeFor, forgeItems } from './forge.ts';

export const genesisTree = 'The Genesis Tree';
// The bench is left out of the list of what makes a line fractured on its own: these say it themselves.
const fracturing = /^(?:Fracturing Orb|Reforging Bench|Essence of the Breach)$/u;

// Before an action every line it has is marked as old, so whatever comes unmarked is its work.
export function markOld(item: Item): Item {
  return { ...item, mods: item.mods.map(mod => mod.origin === undefined ? { ...mod, origin: [] } : mod) };
}

export function markNew(item: Item, sources: string[]): void {
  for (const mod of item.mods)
    mod.origin ??= sources;
}

export function originsOf(mod: Mod): string[] {
  const known = mod.origin ?? [];

  return mod.fractured && !known.some(name => fracturing.test(name)) ? [...known, 'Fractured'] : known;
}

// What a pasted line says about itself. Nothing is guessed.
function read(data: CraftData, base: Base, mod: Mod): string[] {
  const rolled = data.mods.some(entry => entry.text === mod.text && (entry.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0);
  if (!rolled && !mod.crafted && data.grown.some(entry => entry.text === mod.text))
    return [genesisTree];

  if (mod.vaal)
    return ['Vaal Orb'];

  if (mod.desecrated)
    return ['Desecrated'];

  if (mod.crafted) {
    const from = data.essences.filter(essence => essence.effects.some(effect => effect.group === mod.group && effect.text === mod.text));

    return [from.length === 1 ? from[0]!.name : 'Crafted'];
  }

  if (mod.blood) {
    const vials = data.bloodmarks.find(mark => mark.text === mod.text)?.vials ?? [];

    return vials.length === 1 ? [...vials] : [];
  }

  // A mark says by its name and the kind of item which iron, hide or gold put it there.
  if (mod.forge) {
    const from = forgeFor(base.cls).filter(name => forgeItems[name]!.mark === mod.forge);

    return from.length === 1 ? from : [];
  }

  return [];
}

export function readOrigins(data: CraftData, item: Item): Item {
  return { ...item, mods: item.mods.map(mod => ({ ...mod, origin: read(data, item.base, mod) })) };
}
