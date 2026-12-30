import type { CraftData, PoolMod } from './data.ts';
import { make, pool } from './item.ts';
import { pickWeighted } from './weights.ts';
import type { Item, Random, Result } from './item.ts';

// The three choices of the Well of Souls; Omen of Abyssal Echoes rolls them once more.
export function reveal(data: CraftData, source: Item, omens: string[] = [], random: Random = Math.random): Result {
  const item = structuredClone(source);
  const mod = item.mods.find(entry => entry.hidden);
  if (mod === undefined)
    return { item: source, message: 'Скрытых свойств нет.', ok: false, used: [] };
  const again = mod.options !== undefined;
  if (again && (mod.rerolled || !omens.includes('Omen of Abyssal Echoes')))
    return { item: source, message: 'Переброс даёт только Omen of Abyssal Echoes, один раз.', ok: false, used: [] };

  const options = pool(data, { ...item, mods: item.mods.filter(entry => entry !== mod) }, mod.affix, mod.level, true);
  const chosen: PoolMod[] = [];
  while (chosen.length < 3 && options.length) {
    // One choice out of the three comes from the abyss list when there is one.
    const abyss = options.filter(entry => entry.abyss);
    const next = pickWeighted(data, item.base, !chosen.length && abyss.length ? abyss : options, random);
    chosen.push(next);
    options.splice(0, options.length, ...options.filter(entry => entry.group !== next.group));
  }
  if (chosen.length === 0)
    return { item: source, message: 'Открывать нечего: мал уровень предмета.', ok: false, used: [] };
  mod.options = chosen.map(entry => ({ ...make(entry, random), desecrated: true }));
  mod.rerolled = again;

  return { item, message: 'Выбери одно из свойств.', ok: true, used: again ? ['Omen of Abyssal Echoes'] : [] };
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
