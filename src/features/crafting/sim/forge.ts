// The league's smithing: an iron, hide or gold puts a mark in place of a modifier, and the Reforging
// Bench resolves all marks at once. Resin, thread and oil retain the original tier ladder and upgrade it.
import type { CraftData, PoolMod } from './data.ts';
import type { Item, Mod, Random, Result } from './item.ts';

import { make, pool } from './item.ts';
import { textShape, pickWeighted } from './weights.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };

type Forge = { classes: string[], mark?: 'Forgemark' | 'Greater Forgemark' | 'Perfect Forgemark' };

export const bench = 'Reforging Bench';
export const upgradingMark = 'Upgrading Forgemark';
// Goes on jewels only, and the emulator has none.
export const rawBloodstone = 'Raw Bloodstone';
export const forgeItems = consumables.forge as Record<string, Forge>;
export const forgeFor = (cls: string) => Object.keys(forgeItems).filter(name => forgeItems[name]!.classes.includes(cls));

const levels = { 'Forgemark': 0, 'Greater Forgemark': 35, 'Perfect Forgemark': 50 };
const russian = { 'Forgemark': 'Кузнечная метка', 'Greater Forgemark': 'Большая кузнечная метка', 'Perfect Forgemark': 'Совершенная кузнечная метка' };

const taken = (mod: Mod) => [mod.hidden, mod.blood, mod.forge !== undefined].includes(true);
type Mark = keyof typeof levels;
// The line a mark leaves in place of the modifier it took.
export const forgeLine = (affix: Mod['affix'], mark: Mark, index: number): Mod => ({ affix, group: `forge-${index}`, text: mark, ru: russian[mark], rolls: [], level: 0, tags: [], forge: mark });
export const isMark = (text: string): text is Mark => Object.hasOwn(levels, text);

// An upgrading mark is capped by ITEM level, not the resulting modifier level. Match the actual
// natural tier (also for an exact crafted-essence range whose stored level is zero).
// https://poe2db.tw/us/Upgrading_Forgemarks
// https://exalted.gg/poe2/Sanguar_Thread
const normalized = (text: string) => text.replace(/[—–]/gu, '-');
export function upgradingTier(data: CraftData, item: Item, mod: Mod): PoolMod | undefined {
  const ladder = data.mods.filter(entry => entry.affix === mod.affix && entry.group === mod.group && !entry.abyss && textShape(entry.text) === textShape(mod.text)
    && (entry.spawn.find(([tag]) => item.base.tags.includes(tag))?.[1] ?? 0) > 0).sort((a, b) => a.level - b.level);
  const exact = ladder.filter(entry => normalized(entry.text) === normalized(mod.text));
  const current = exact.find(entry => entry.level === mod.level) ?? (exact.length === 1 ? exact[0] : undefined);

  return current === undefined ? undefined : ladder.find(entry => entry.level > current.level);
}

export function forgeTarget(data: CraftData, item: Item, name: string, mod: Mod): boolean {
  if (forgeRefusal(item, name) !== undefined || taken(mod))
    return false;

  return forgeItems[name]!.mark !== undefined || (!mod.desecrated && upgradingTier(data, item, mod) !== undefined);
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

  const minimum = mark === undefined ? 0 : levels[mark];
  if (item.level < minimum)
    return `Нужен предмет уровня ${minimum} или выше.`;

  // Crimson, Scarlet and Vermilion stop at item level 64, resin, thread and oil at 35.
  const limit = mark === undefined ? 35 : mark === 'Forgemark' ? 64 : 100;

  return item.level > limit ? `Работает до уровня предмета ${limit}.` : undefined;
}

export function applyForge(data: CraftData, source: Item, name: string, _random: Random, target?: number): Result {
  const item = structuredClone(source);
  const fail = (message: string): Result => ({ item: source, message, ok: false, used: [] });
  const { mark } = forgeItems[name]!;
  const mod = item.mods[target ?? -1];
  const refusal = forgeRefusal(item, name);
  if (refusal !== undefined)
    return fail(refusal);

  if (mod === undefined)
    return fail('Нажми на свойство.');

  // A mark takes the place of a revealed Desecrated line too; resin, thread and oil leave it alone.
  if (taken(mod) || (mark === undefined && mod.desecrated))
    return fail('На это свойство метку не поставить.');

  if (mark === undefined) {
    const next = upgradingTier(data, item, mod);
    if (next === undefined)
      return fail('У этого свойства нет следующего тира.');

    // The old modifier occupies its original group and slot until the single bench operation.
    item.mods[target!] = { ...mod, forge: upgradingMark, origin: [...mod.origin ?? [], name] };

    return { item, message: 'Повышающая метка поставлена. Перекуй у кузнеца после всех меток.', ok: true, used: [] };
  }

  item.mods[target!] = forgeLine(mod.affix, mark, target!);

  return { item, message: 'Метка поставлена. Перекуй у кузнеца.', ok: true, used: [] };
}

export function reforge(data: CraftData, source: Item, random: Random): Result {
  const item = structuredClone(source);
  let done = 0;

  for (const [index, mod] of item.mods.entries()) {
    if (mod.forge === undefined)
      continue;

    if (mod.forge === upgradingMark) {
      const upgraded = upgradingTier(data, item, mod);
      if (mod.fractured || upgraded === undefined)
        return { item: source, message: 'Повышающую метку нельзя раскрыть: исходное свойство недоступно.', ok: false, used: [] };

      // Preserve the source provenance and crafted flag: there is not enough evidence to grant an
      // extra crafted slot after an upgrade. The tier and the fracture themselves are verified.
      item.mods[index] = { ...make(upgraded, random), fractured: true, crafted: mod.crafted, origin: [...mod.origin ?? [], bench] };
      done++;
      continue;
    }

    const all = pool(data, item, mod.affix);
    const strong = all.filter(entry => entry.level >= levels[mod.forge as keyof typeof levels]);
    // Nothing that high for this base: the best there is may still roll.
    const options = strong.length ? strong : all.sort((a, b) => b.level - a.level).slice(0, 1);
    if (options.length === 0)
      continue;

    item.mods[index] = { ...make(pickWeighted(data, item.base, options, random), random), fractured: true, origin: [...mod.origin ?? [], bench] };
    done++;
  }

  return done ? { item, message: `Перековано свойств: ${done}. Они расколоты.`, ok: true, used: [] } : { item: source, message: 'Перековывать нечего.', ok: false, used: [] };
}
