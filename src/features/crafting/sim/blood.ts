// Bloodvials: the chosen suffix of a rare item gives way to a Bloodmark.
import type { Base, Bloodmark, CraftData } from './data.ts';
import type { Item, Mod, Random, Result } from './item.ts';

import { pick, roll } from './item.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };

export const vialClasses: Record<string, string[]> = consumables.vials;

export const vialsFor = (cls: string) => Object.keys(vialClasses).filter(name => vialClasses[name]!.includes(cls));
export const marksFor = (data: CraftData, base: Base, vial?: string) => data.bloodmarks.filter(mark => (vial === undefined || mark.vials.includes(vial)) && mark.spawn.some(tag => base.tags.includes(tag)));

export const markMod = (mark: Bloodmark, rolls: number[]): Mod => ({ affix: 's', group: mark.group, text: mark.text, ru: mark.ru, level: mark.level, tags: [], rolls, blood: true });

export function vialRefusal(item: Item, name: string): string | undefined {
  if (!vialClasses[name]!.includes(item.base.cls))
    return 'Этот флакон не для такого предмета.';

  if (item.rarity !== 'rare')
    return 'Нужен редкий предмет.';

  // The lowest Bloodmark asks for this item level.
  if (item.level < 65)
    return 'Нужен предмет уровня 65 или выше.';

  if (item.mods.some(mod => mod.fractured))
    return 'На предмете с расколотым свойством метку не поставить.';

  return item.mods.some(mod => mod.blood) ? 'Кровавая метка на предмете может быть только одна.' : undefined;
}

export function applyVial(data: CraftData, source: Item, name: string, random: Random, target?: number): Result {
  const item = structuredClone(source);
  const fail = (message: string): Result => ({ item: source, message, ok: false, used: [] });
  const refusal = vialRefusal(item, name);
  if (refusal !== undefined)
    return fail(refusal);

  const chosen = item.mods[target ?? -1];
  if (chosen?.affix !== 's')
    return fail('Нажми на суффикс, который заменить.');

  // No source says a mark may take the place of another: kept forbidden until one does.
  if (chosen.forge !== undefined)
    return fail('Здесь уже стоит метка: метку на метку не поставить.');

  // The weights of the marks are not published: every one is as likely.
  const options = marksFor(data, item.base, name).filter(mark => mark.level <= item.level);
  if (options.length === 0)
    return fail('Нужен предмет уровня 65 или выше.');

  const mark = pick(options, random);
  item.mods[target!] = markMod(mark, roll(mark.text, random));

  return { item, message: 'Суффикс заменён кровавой меткой.', ok: true, used: [] };
}
