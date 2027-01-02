// Everything that is not an orb: quality, abyss bones, fluxes, essences and augments.
import type { CraftData } from './data.ts';
import type { Item, Mod, Random, Result } from './item.ts';

import { jewellery } from './data.ts';
import { catalysts, maxQuality, pick, remove, roll, room, side, affixLimit, astridCreativity, craftedLimit, modGroup, familiesOverlap, modGroups } from './item.ts';
import { applyVial, vialClasses } from './blood.ts';
import { applyForge, bench, forgeItems, rawBloodstone, reforge } from './forge.ts';
import { allBound, boundInserted, boundNotice, isBound } from './bound.ts';
import { isCurrentAugment } from './current-augments.ts';
import { effectIn } from './unique.ts';
import { morphGuideOnly, morphRule } from './morph.ts';
import { boneName, boneRefusal, isAbyssMark } from './bones.ts';
import { transform } from './transform.ts';
import { guaranteedEffect, isAlloy, verifiedEffect } from './guaranteed-families.ts';

import consumables from '../data/craft-consumables.json' with { type: 'json' };

export const qualityCurrency: Record<string, string[]> = consumables.quality;
export const infusers: Record<string, string[]> = consumables.infusers;
const elements: Record<string, string> = consumables.flux;

export function applyOther(data: CraftData, source: Item, name: string, omens: string[], random: Random, socket?: number): Result {
  const item = structuredClone(source);
  const used: string[] = [];
  const fail = (message: string): Result => ({ item: source, message, ok: false, used: [] });
  const done = (message: string): Result => ({ item, message, ok: true, used });
  const cls = item.base.cls;

  if (name === rawBloodstone)
    return fail('Только на самоцветы: их в мастерской пока нет');

  if (forgeItems[name])
    return applyForge(data, source, name, random, socket);

  if (name === bench)
    return reforge(data, source, random);

  if (vialClasses[name])
    return applyVial(data, source, name, random, socket);

  if (catalysts[name]) {
    if (!jewellery.includes(cls))
      return fail('Катализаторы только для колец и амулетов.');

    const current = item.catalyst === name ? item.quality : 0;
    if (current >= maxQuality(item))
      return fail('Качество уже максимальное.');

    item.quality = Math.min(maxQuality(item), current + 5);
    item.catalyst = name;

    return done(`Качество ${item.quality}%.`);
  }

  if (qualityCurrency[name]) {
    if (!qualityCurrency[name].includes(cls))
      return fail('Не тот тип предмета.');

    if (item.quality >= maxQuality(item))
      return fail('Качество уже максимальное.');

    item.quality = Math.min(maxQuality(item), item.quality + 5);

    return done(`Качество ${item.quality}%.`);
  }

  if (infusers[name]) {
    if (!infusers[name].includes(cls))
      return fail('Не тот тип предмета.');

    const max = maxQuality(item);
    if (item.quality < max)
      return fail(`Сначала доведи качество до ${max}%.`);

    if (item.quality >= Math.min(max + 10, 50))
      return fail('Выше уже некуда.');

    // Community estimate: the first use is safe, each percent over adds 5% to the risk.
    item.corrupted = random() < (item.quality - max) * 0.05;
    item.quality++;

    return done(item.corrupted ? `Качество ${item.quality}%, но предмет осквернён.` : `Качество ${item.quality}%.`);
  }

  const bone = boneName.exec(name);
  if (bone) {
    const refusal = boneRefusal(item, name, omens, data);
    if (refusal)
      return fail(refusal);

    const [, age] = bone;
    const mark = item.mods.find(isAbyssMark);
    if (mark) {
      // Game glossary guarantees removal of the Mark. Preserve its slot and the known bone
      // floor; the Mark's extra tier effect is undisclosed and the reveal is illustrative.
      // https://poe2db.tw/us/Mark_of_the_Abyssal_Lord
      item.mods[item.mods.indexOf(mark)] = { affix: mark.affix, group: '', text: '', rolls: [], level: age === 'Ancient' ? 40 : 0, tags: [], desecrated: true, hidden: true, markReplacement: true, markSource: mark.markSource, origin: [...mark.origin ?? [], name] };

      return done('Метка заменена. Открой скрытое свойство: точный порог повышенного тира неизвестен.');
    }

    let affix = side(omens, 'Necromancy', used);
    const full = item.mods.length >= affixLimit(item, 'p') + affixLimit(item, 's') || (affix !== undefined && !room(item, affix));
    if (full) {
      const removed = remove(item, random, mod => affix === undefined || mod.affix === affix);
      if (removed === undefined)
        return fail('Нет места под свойство.');

      affix = removed.affix;
    }

    affix ??= pick((['p', 's'] as const).filter(value => room(item, value)), random);
    item.mods.push({ affix, group: '', text: '', rolls: [], level: age === 'Ancient' ? 40 : 0, tags: [], desecrated: true, hidden: true });

    return done('Появилось скрытое свойство: нажми на него, чтобы открыть.');
  }

  if (elements[name] && item.rarity === 'unique')
    return fail('На уникальных не меняет.');

  if (elements[name]) {
    const to = elements[name];
    const group = `${to}Resistance`;
    // 1.0 Fluxes can no longer create multiple modifiers of the same type.
    if (item.mods.some(mod => modGroups(mod).includes(group)))
      return fail('Такое сопротивление уже есть: Flux не создаёт второй однотипный модификатор.');

    // PoE2DB Void Flux equivalencies: the 8 normal elemental resistance tiers map to 6 chaos tiers.
    const from = /^(?:\+)?\((\d+)-(\d+)\)% to (Fire|Cold|Lightning) Resistance$/u;
    const chaos = [4, 8, 12, 16, 16, 20, 20, 24];
    const elemental = [6, 11, 16, 21, 26, 31, 36, 41];
    const options = item.mods.flatMap((mod) => {
      const match = from.exec(mod.text);
      if (mod.fractured || mod.hidden)
        return [];

      if (match === null || match[3] === to)
        return [];

      const tier = elemental.indexOf(Number(match[1]));
      if (tier === -1 || Number(match[2]) !== elemental[tier]! + 4)
        return [];

      const low = to === 'Chaos' ? chaos[tier]! : elemental[tier]!;
      const high = low + (to === 'Chaos' ? 3 : 4);
      const text = `+(${low}-${high})% to ${to} Resistance`;
      const equivalent = data.mods.find(entry => entry.group === group && entry.affix === mod.affix && entry.text === text
        && entry.spawn.some(([tag, weight]) => weight > 0 && item.base.tags.includes(tag)));

      return equivalent === undefined ? [] : [{ mod, equivalent }];
    });

    if (options.length === 0)
      return fail('Нет подходящего сопротивления или его преобразование пока не моделируется.');

    const { mod, equivalent } = pick(options, random);
    mod.text = equivalent.text;
    mod.origin = [...mod.origin ?? [], name];
    mod.group = equivalent.group;
    mod.ru = equivalent.ru;
    mod.level = equivalent.level;
    mod.tags = equivalent.tags;
    mod.rolls = roll(equivalent.text, random);

    return done('Сопротивление изменено. Значение переброшено в диапазоне нового свойства.');
  }

  const essence = data.essences.find(entry => entry.name === name);
  if (essence) {
    const effect = guaranteedEffect(essence, cls);
    if (effect === undefined)
      return fail(isAlloy(name) ? 'Для этого класса свойство сплава не подтверждено.' : 'Эта эссенция не для такого предмета.');

    if (item.rarity !== (essence.upgrade ? 'magic' : 'rare'))
      return fail(essence.upgrade ? 'Нужен магический предмет.' : 'Нужен редкий предмет.');

    if (item.mods.filter(mod => mod.crafted).length >= craftedLimit(item))
      return fail('Достигнут лимит ремесленных свойств предмета.');

    const checked = verifiedEffect(name, effect, cls);
    const occupied = item.mods.find(mod => familiesOverlap(mod, effect));
    const protectedFamily = (mod: Mod) => mod.fractured || modGroups(mod).length > 1;
    const cannotReplace = (mod: Mod) => isAlloy(name) || (checked ? protectedFamily(mod) : mod.fractured);
    if (occupied && cannotReplace(occupied))
      return fail('Свойство из этой группы уже есть. Предмет не изменён.');

    let affix = effect.affix ?? undefined;
    let markSource: Mod['markSource'];
    if (essence.upgrade) {
      item.rarity = 'rare';
      affix ??= room(item, 'p') ? 'p' : 's';
    } else {
      const forced = side(omens, 'Crystallisation', used);
      // With the needed half full, the removed modifier has to come from it.
      const needed = affix && !room(item, affix) ? affix : undefined;
      if (forced && needed && forced !== needed)
        return fail('С этим оменом для нового свойства не освободится место.');

      const half = forced ?? needed;
      const removed = remove(item, random, mod => half === undefined || mod.affix === half);
      if (removed === undefined)
        return fail('Нечего заменить.');

      affix ??= removed.affix;
      if (name === 'Essence of the Abyss')
        markSource = removed.markSource ?? { affix: removed.affix, group: removed.group, text: removed.text, level: removed.level };
    }

    // Never erase an additional modifier to make an essence fit: only the
    // one chosen replacement may disappear. In particular, a fracture is immutable.
    const collision = item.mods.find(mod => checked ? familiesOverlap(mod, effect) : modGroup(mod) === effect.group);

    if (collision) {
      if (cannotReplace(collision))
        return fail('Свойство из этой группы уже есть. Предмет не изменён.');

      // Ordinary single-family replacement is the older model. Unlike
      // verified alloy guards, its exact collision behavior isn't established.
      item.mods.splice(item.mods.indexOf(collision), 1);
    }

    const text = effect.text.replace('Strength, Dexterity or Intelligence', () => pick(['Strength', 'Dexterity', 'Intelligence'], random));
    item.mods.push({ affix, group: effect.group, text, ru: effect.ru, level: 0, tags: effect.tags, rolls: roll(text, random), crafted: true, ...markSource ? { markSource } : {}, ...essence.fractured ? { fractured: true } : {} });

    return done(occupied && !isAlloy(name) ? 'Добавлено свойство. Внимание: замена существующей семьи обычной эссенцией не подтверждена.' : 'Добавлено гарантированное свойство.');
  }

  const augment = data.augments.find(entry => entry.name === name);
  if (augment) {
    if (!isCurrentAugment(augment))
      return fail('Эта руна недоступна для нового крафта в текущей лиге.');

    if (item.corrupted && (name === astridCreativity || name === "Serle's Triumph"))
      return fail('Эту вставку нельзя установить в осквернённый или освящённый предмет.');

    if (morphRule(name)?.mode === 'guide')
      return fail(morphGuideOnly);

    const effect = effectIn(item, augment);
    if (effect === undefined)
      return fail('Это не вставить в такой предмет.');

    if (item.sockets.length === 0)
      return fail('Нет гнезда: сначала Artificer\'s Orb.');

    // Without a chosen socket only an empty one is filled: nothing is replaced unasked.
    const target = socket ?? item.sockets.indexOf(null);
    if (socket === undefined && target < 0)
      return fail(item.sockets.every(isBound) ? allBound : 'Пустых гнёзд нет: нажми на то гнездо, вставку в котором заменить.');

    if (!Number.isInteger(target) || target < 0 || target >= item.sockets.length)
      return fail('Такого гнезда нет.');

    const old = item.sockets[target];
    if (isBound(old))
      return fail(boundNotice);

    if (name === astridCreativity && item.sockets.includes(astridCreativity))
      return fail("Astrid's Creativity: не больше одной на предмете.");

    if (name !== astridCreativity && morphRule(name) && item.sockets.includes(name))
      return fail('Допускается только одна такая руна на предмете.');

    item.sockets[target] = name;
    const rewritten = transform(data, item, name, random);
    if (rewritten)
      return done(`Вставлено в гнездо, свойств переписано: ${rewritten}.`);

    if (isBound(name))
      return done(boundInserted);

    if (old)
      return done(`${old} уничтожена, вставлено новое.`);

    return done('Вставлено в гнездо.');
  }

  return fail('В мастерской это пока не работает.');
}
