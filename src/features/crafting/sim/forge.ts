// The league's smithing: an iron, hide or gold puts a mark in place of a modifier, and the Reforging
// Bench turns every mark into a new fractured modifier. Resin, thread and oil raise a tier instead.
import { armours, casterWeapons, martial } from './data.ts';
import type { CraftData, PoolMod } from './data.ts';
import { make, pool } from './item.ts';
import { textShape, pickWeighted } from './weights.ts';
import type { Item, Mod, Random, Result } from './item.ts';

type Forge = { classes: string[], mark?: 'Forgemark' | 'Greater Forgemark' | 'Perfect Forgemark' };

export const bench = 'Reforging Bench';
// Goes on jewels only, and the emulator has none.
export const rawBloodstone = 'Raw Bloodstone';
const weapons = [...martial, ...casterWeapons, 'Quiver'];
const worn = [...armours, 'Belt'];
const jewels = ['Amulet', 'Ring'];
const family = (classes: string[], names: string[]): [string, Forge][] => names.map((name, index) => [name, { classes, mark: (['Forgemark', 'Greater Forgemark', 'Perfect Forgemark'] as const)[index] }]);
export const forgeItems: Record<string, Forge> = Object.fromEntries([
  ...family(weapons, ['Crimson Iron', 'Sanguine Iron', 'Sovereign Iron']),
  ...family(worn, ['Scarlet Hide', 'Incurable Hide', 'Undying Hide']),
  ...family(jewels, ['Vermilion Gold', 'Auric Gold', 'Eternal Gold']),
  ['Sanguar Resin', { classes: weapons }], ['Sanguar Thread', { classes: worn }], ['Sanguar Oil', { classes: jewels }],
]);
export const forgeFor = (cls: string) => Object.keys(forgeItems).filter(name => forgeItems[name]!.classes.includes(cls));

const levels = { 'Forgemark': 0, 'Greater Forgemark': 35, 'Perfect Forgemark': 50 };
const russian = { 'Forgemark': 'Кузнечная метка', 'Greater Forgemark': 'Большая кузнечная метка', 'Perfect Forgemark': 'Совершенная кузнечная метка' };

const taken = (mod: Mod) => [mod.desecrated, mod.hidden, mod.blood, mod.forge !== undefined].includes(true);

// The next tier of the same modifier that the item level allows.
function higher(data: CraftData, item: Item, mod: Mod): PoolMod | undefined {
  return data.mods.filter(entry => entry.affix === mod.affix && entry.group === mod.group && !entry.abyss && textShape(entry.text) === textShape(mod.text)
    && entry.level > mod.level && entry.level <= item.level && entry.spawn.some(([tag, weight]) => weight > 0 && item.base.tags.includes(tag)))
    .sort((a, b) => a.level - b.level)[0];
}

// Why this currency cannot work on the item at all, whatever modifier is clicked.
export function forgeRefusal(item: Item, name: string): string | undefined {
  const { classes, mark } = forgeItems[name]!;
  if (!classes.includes(item.base.cls))
    return 'Это не для такого предмета.';
  if (item.rarity !== 'rare')
    return 'Нужен редкий предмет.';
  if (item.mods.some(entry => entry.fractured))
    return 'Предмет с расколотым свойством уже не перековать.';
  // Crimson, Scarlet and Vermilion stop at item level 64, resin, thread and oil at 35.
  const limit = mark === undefined ? 35 : mark === 'Forgemark' ? 64 : 100;

  return item.level > limit ? `Работает до уровня предмета ${limit}.` : undefined;
}

export function applyForge(data: CraftData, source: Item, name: string, random: Random, target?: number): Result {
  const item = structuredClone(source);
  const fail = (message: string): Result => ({ item: source, message, ok: false, used: [] });
  const { mark } = forgeItems[name]!;
  const mod = item.mods[target ?? -1];
  const refusal = forgeRefusal(item, name);
  if (refusal !== undefined)
    return fail(refusal);
  if (mod === undefined)
    return fail('Нажми на свойство.');
  if (taken(mod))
    return fail('На это свойство метку не поставить.');
  if (mark === undefined) {
    const next = higher(data, item, mod);
    if (next === undefined)
      return fail('Тир выше на этом уровне предмета нет.');
    item.mods[target!] = make(next, random);

    return { item, message: 'Тир свойства поднят.', ok: true, used: [] };
  }
  item.mods[target!] = { affix: mod.affix, group: `forge-${target}`, text: mark, ru: russian[mark], rolls: [], level: 0, tags: [], forge: mark };

  return { item, message: 'Метка поставлена. Перекуй у кузнеца.', ok: true, used: [] };
}

export function reforge(data: CraftData, source: Item, random: Random): Result {
  const item = structuredClone(source);
  let done = 0;
  for (const [index, mod] of item.mods.entries()) {
    if (mod.forge === undefined)
      continue;

    const all = pool(data, item, mod.affix);
    const strong = all.filter(entry => entry.level >= levels[mod.forge as keyof typeof levels]);
    // Nothing that high for this base: the best there is may still roll.
    const options = strong.length ? strong : all.sort((a, b) => b.level - a.level).slice(0, 1);
    if (options.length === 0)
      continue;
    item.mods[index] = { ...make(pickWeighted(data, item.base, options, random), random), fractured: true };
    done++;
  }

  return done ? { item, message: `Перековано свойств: ${done}. Они расколоты.`, ok: true, used: [] } : { item: source, message: 'Перековывать нечего.', ok: false, used: [] };
}
