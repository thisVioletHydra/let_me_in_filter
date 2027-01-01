type AffixIdentity = {
  affix: string,
  level: number,
  group: string,
  text: string,
  tags: readonly string[],
  spawn: readonly (readonly [string, number])[],
  abyss?: boolean,
};

// Exact same identity used to associate a modifier with its real name; no fuzzy grouping by weight or text.
export const affixKey = (mod: AffixIdentity) => JSON.stringify([mod.affix, mod.level, mod.group, mod.text, mod.tags, mod.spawn, Boolean(mod.abyss)]);

// Compact order check for the generated parallel name array. The runtime still uses exact JSON keys,
// not these checksums, for lookup; a stale array fails closed instead of guessing names.
export function affixPoolSignature(mods: readonly AffixIdentity[]): string {
  let high = 0x811c9dc5;
  let low = 0x9e3779b9;

  for (const mod of mods) {
    const key = affixKey(mod) + '\n';

    for (let index = 0; index < key.length; index++) {
      const code = key.charCodeAt(index);
      high = Math.imul(high ^ code, 0x01000193);
      low = Math.imul(low ^ code, 0x27d4eb2d);
    }
  }

  return (high >>> 0).toString(16).padStart(8, '0') + (low >>> 0).toString(16).padStart(8, '0');
}
