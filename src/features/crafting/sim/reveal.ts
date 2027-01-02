import type { Affix, CraftData, PoolMod } from './data.ts';
import type { Item, Mod, Random, Result } from './item.ts';

import { make, pool, room } from './item.ts';
import { tierOf } from './tiers.ts';
import { estimateFor, pickWeighted, textShape, weightOf } from './weights.ts';

// Old saved Mark placeholders had no Ancient floor. Recover it only from a known bone origin.
export const revealFloor = (mod: Mod): number => Math.max(mod.level, mod.markReplacement && mod.origin?.some(name => /^Ancient (?:Jawbone|Rib|Collarbone)$/u.test(name)) ? 40 : 0);

// The published minimum-level keyword preserves otherwise excluded modifier types.
// https://poe2db.tw/us/Minimum_Modifier_Level — retain their highest reachable tier.
// Restrict this interpretation to bone reveals; ordinary currency uses its own pool.
export function bonePool(data: CraftData, item: Item, affix: Affix, minimum = 0): PoolMod[] {
  const options = pool(data, item, affix, 0, true);
  if (minimum === 0)
    return options;

  // Exclusive affix groups may contain distinct Abyss/ordinary effects, not just tiers.
  const family = (mod: PoolMod) => `${mod.group}|${mod.abyss ?? false}|${textShape(mod.text)}`;
  const best = new Map<string, number>();

  for (const mod of options)
    best.set(family(mod), Math.max(best.get(family(mod)) ?? 0, mod.level));

  return options.filter(mod => mod.level >= minimum || mod.level === best.get(family(mod)));
}

// Mark's higher-tier effect is not quantified in the game text. Use the ordinary bone
// pool as an illustrative superset, never infer a threshold from the replaced affix.
function candidates(data: CraftData, item: Item, mod: Mod): PoolMod[] {
  const remaining = { ...item, mods: item.mods.filter(entry => entry !== mod) };
  if (mod.markReplacement && !room(remaining, mod.affix))
    return [];

  return bonePool(data, remaining, mod.affix, revealFloor(mod));
}

function draw(data: CraftData, item: Item, mod: Mod, random: Random): Mod[] {
  const options = candidates(data, item, mod);
  const chosen: PoolMod[] = [];
  while (chosen.length < 3 && options.length) {
    // One choice out of the three comes from the abyss list when there is one.
    const abyss = options.filter(entry => entry.abyss);
    const next = pickWeighted(data, item.base, !chosen.length && abyss.length ? abyss : options, random);
    chosen.push(next);
    options.splice(0, options.length, ...options.filter(entry => entry.group !== next.group));
  }

  return chosen.map(entry => ({ ...make(entry, random), desecrated: true, ...mod.markReplacement ? { markRevealEstimate: true, markSource: mod.markSource } : {} }));
}

// Not in the game: three other choices for a look, free and with no omen spent.
export function lookAgain(data: CraftData, source: Item, random: Random = Math.random): Item {
  const item = structuredClone(source);
  const mod = item.mods.find(entry => entry.hidden && entry.options);
  if (mod === undefined)
    return source;

  mod.options = draw(data, item, mod, random);

  return item;
}

export type Possible = { text: string, ru?: string, abyss: boolean, tiers: [number, number], share?: number };

// Everything the hidden line may become, one row for each kind, with the share its known weights give it.
export function possible(data: CraftData, item: Item): Possible[] {
  const mod = item.mods.find(entry => entry.hidden);
  if (mod === undefined)
    return [];

  const list = candidates(data, item, mod);
  const weights = list.map(entry => weightOf(data, item.base, entry));
  // The Focus estimate is not measured reveal odds; avoid reporting a stale raw-weight share.
  const hasEstimate = mod.markReplacement || list.some(entry => entry.level < revealFloor(mod)) || weights.some(weight => weight === undefined) || list.some((entry, index) => estimateFor(item.base, entry, weights[index]) !== undefined);
  const total = hasEstimate ? 0 : weights.reduce<number>((sum, weight) => sum + (weight ?? 0), 0);
  const rows = new Map<string, Possible & { level: number }>();

  for (const [index, entry] of list.entries()) {
    const key = `${entry.abyss ?? false}|${entry.group}|${textShape(entry.text)}`;
    const tier = tierOf(data, item, { ...entry, rolls: [] })?.tier ?? 1;
    const weight = weights[index];
    const row = rows.get(key) ?? { text: entry.text, ru: entry.ru, abyss: entry.abyss ?? false, tiers: [tier, tier] as [number, number], level: -1 };
    row.tiers = [Math.min(row.tiers[0], tier), Math.max(row.tiers[1], tier)];
    if (weight !== undefined && total)
      row.share = (row.share ?? 0) + weight / total;

    if (entry.level > row.level)
      Object.assign(row, { text: entry.text, ru: entry.ru, level: entry.level });

    rows.set(key, row);
  }

  return [...rows.values()].sort((a, b) => Number(b.abyss) - Number(a.abyss) || (b.share ?? 0) - (a.share ?? 0))
    .map(({ level, ...row }) => {
      // The level only selects the representative tier; it isn't part of the result.
      void level;

      return row;
    });
}

// The three choices of the Well of Souls; Omen of Abyssal Echoes rolls them once more.
export function reveal(data: CraftData, source: Item, omens: string[] = [], random: Random = Math.random): Result {
  const item = structuredClone(source);
  const mod = item.mods.find(entry => entry.hidden);
  if (mod === undefined)
    return { item: source, message: 'Скрытых свойств нет.', ok: false, used: [] };

  const again = mod.options !== undefined;
  if (again && (mod.rerolled || !omens.includes('Omen of Abyssal Echoes')))
    return { item: source, message: 'Переброс даёт только Omen of Abyssal Echoes, один раз.', ok: false, used: [] };

  const chosen = draw(data, item, mod, random);
  if (chosen.length === 0)
    return { item: source, message: 'Открывать нечего: мал уровень предмета.', ok: false, used: [] };

  mod.options = chosen;
  mod.rerolled = again;

  return { item, message: mod.markReplacement ? 'Выбери одно из свойств (приблизительная модель).' : 'Выбери одно из свойств.', ok: true, used: again ? ['Omen of Abyssal Echoes'] : [] };
}

export function choose(source: Item, index: number): Item {
  const item = structuredClone(source);
  const at = item.mods.findIndex(entry => entry.hidden);
  const hidden = item.mods[at];
  const option = hidden?.options?.[index];
  // The line remembers the bone and the omens that opened it.
  if (hidden && option)
    item.mods[at] = { ...option, origin: [...hidden.origin ?? [], ...hidden.rerolled ? ['Omen of Abyssal Echoes'] : []] };

  return item;
}
