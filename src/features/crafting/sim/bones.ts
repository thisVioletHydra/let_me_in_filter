// Shared bone applicability: the simulator, shelf, preview and guide must agree.
import type { CraftData } from './data.ts';
import type { Item, Mod } from './item.ts';

import { room, side } from './item.ts';
import { bonePool } from './reveal.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };

export const bones: Record<string, string[]> = consumables.bones;

export const boneName = /^(Gnawed|Preserved|Ancient|Altered) (Jawbone|Rib|Collarbone)$/u;
export const isAbyssMark = (mod: Mod) => mod.group === 'Essence of the Abyss' || /^(?:Bears the )?Mark of the Abyssal Lord$/u.test(mod.text);

// Every allowable replacement must be evaluated against the item after removal.
export function boneTargets(item: Item, omens: readonly string[]) {
  const forced = side([...omens], 'Necromancy', []);
  const mark = item.mods.find(isAbyssMark);
  const sides = forced ? [forced] : (['p', 's'] as const).filter(affix => room(item, affix));
  const full = !sides.length || (forced && !room(item, forced));
  const targets = mark ? [mark] : full ? item.mods.filter(mod => !mod.fractured && (!forced || mod.affix === forced)) : [];

  return targets.length
    ? targets.map(mod => ({ remaining: { ...item, mods: item.mods.filter(entry => entry !== mod) }, affix: mod.affix }))
    : sides.map(affix => ({ remaining: item, affix }));
}

// Pure eligibility shared by the action and its preview. No entropy or omen consumption.
export function boneRefusal(item: Item, name: string, omens: readonly string[] = [], data?: CraftData): string | undefined {
  const bone = boneName.exec(name);
  if (bone === null)
    return undefined;

  if (item.destroyed)
    return 'Предмета больше нет: выброси его и возьми новый.';

  if (item.mods.some(mod => mod.hidden && mod.markReplacement))
    return 'Сначала раскрой свойство после Mark of the Abyssal Lord.';

  if (item.corrupted || item.sanctified || item.mirrored)
    return 'Этот предмет уже нельзя изменить.';

  const [, age, kind] = bone;
  if (age === 'Altered')
    return 'Особый пул Altered-костей в симуляторе не реализован. Кость не потрачена.';

  if (!bones[kind!]!.includes(item.base.cls))
    return 'Эта кость не для такого предмета.';

  if (item.rarity !== 'rare')
    return 'Нужен редкий предмет.';

  if (item.mods.some(mod => mod.desecrated))
    return 'Предмет с Desecrated свойствами нельзя очернить повторно.';

  if (age === 'Gnawed' && item.level > 64)
    return 'Gnawed кости работают до уровня предмета 64.';

  if (age === 'Ancient' && item.level < 40)
    return 'Ancient кости требуют уровень предмета не ниже 40.';

  const marks = item.mods.filter(isAbyssMark);
  const mark = marks[0];
  const ambiguousMark = marks.length > 1 || mark?.fractured || mark?.hidden;
  if (mark && (ambiguousMark || omens.some(omen => omen !== 'Omen of Abyssal Echoes')))
    return 'Сочетание Mark of the Abyssal Lord с другой меткой, расколом или оменом пока не моделируется.';

  const forced = side([...omens], 'Necromancy', []);
  if (!mark && (forced ? !room(item, forced) : !room(item, 'p') && !room(item, 's'))
    && !item.mods.some(mod => !mod.fractured && (!forced || mod.affix === forced)))
    return 'Нет места под свойство.';

  if (data) {
    // Refuse an incomplete simulation rather than creating an unrevealable placeholder.
    if (boneTargets(item, omens).some(({ remaining, affix }) => !bonePool(data, remaining, affix, age === 'Ancient' ? 40 : 0).length))
      return 'В базе симулятора нет подходящих вариантов раскрытия. Кость не потрачена.';
  }

  return undefined;
}
