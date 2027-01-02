// The rules of the craft emulator. Pure functions: an item goes in, a changed copy comes out.
// Every roll is equally likely: the game does not publish modifier weights.
import type { CraftData } from './data.ts';
import type { Item, Random, Result } from './item.ts';

import { armours, martial } from './data.ts';
import { pickWeighted } from './weights.ts';
import { add, catalysts, blockedCurrency, make, modText, pick, pool, remove, roll, side, rollImplicits, range } from './item.ts';
import { socketLimit } from './gear.ts';
import { markNew, markOld } from './origin.ts';
import { divineBeyond } from './unique.ts';
import { applyOther } from './materials.ts';

const rarities = { normal: 'обычный', magic: 'магический', rare: 'редкий', unique: 'уникальный' };

// A refusal over rarity also says what the item is now.
export function apply(data: CraftData, source: Item, name: string, omens: string[] = [], random: Random = Math.random, socket?: number): Result {
  const result = act(data, markOld(source), name, omens, random, socket);
  if (result.ok)
    markNew(result.item, [name, ...result.used.filter(omen => omen !== name)]);
  else
    result.item = source;

  if (result.ok || !/^Нужен (?:обычный|магический|редкий)[^.]*\.$/u.test(result.message))
    return result;

  return { ...result, message: `${result.message.slice(0, -1)}, а этот ${rarities[source.rarity]}.` };
}

function locked(data: CraftData, item: Item, name: string): boolean {
  if (item.sanctified || item.mirrored)
    return true;

  return item.corrupted === true && data.augments.every(entry => entry.name !== name);
}

function act(data: CraftData, source: Item, name: string, omens: string[], random: Random, socket?: number): Result {
  const item = structuredClone(source);
  const used: string[] = [];
  const fail = (message: string): Result => ({ item: source, message, ok: false, used: [] });
  const done = (message: string): Result => ({ item, message, ok: true, used });
  const has = (omen: string) => omens.includes(omen) && used.push(omen) > 0;
  const cls = item.base.cls;

  if (item.destroyed)
    return fail('Предмета больше нет: выброси его и возьми новый.');

  if (item.mods.some(mod => mod.hidden && mod.markReplacement))
    return fail('Сначала раскрой свойство после Mark of the Abyssal Lord.');

  // Corruption closes the item, yet the sockets it has still take augments.
  if (locked(data, item, name))
    return fail('Этот предмет уже нельзя изменить.');

  const tier = /^(Greater|Perfect) (Orb of Transmutation|Orb of Augmentation|Regal Orb|Exalted Orb|Chaos Orb)$/u.exec(name);
  const orb = tier?.[2] ?? name;
  const minimum = tier ? ({
    'Orb of Transmutation': [44, 70],
    'Orb of Augmentation': [44, 70],
    'Regal Orb': [35, 50],
    'Exalted Orb': [35, 50],
    'Chaos Orb': [35, 50],
  }[orb]![tier[1] === 'Greater' ? 0 : 1]!) : 0;

  if (minimum > item.level)
    return fail(`Нужен предмет уровня ${minimum} или выше.`);

  switch (orb) {
    case 'Orb of Transmutation':
      if (item.rarity !== 'normal')
        return fail('Нужен обычный (белый) предмет.');

      item.rarity = 'magic';

      return add(data, item, random, minimum) ? done('Предмет стал магическим.') : fail('Подходящих свойств нет: мал уровень предмета.');
    case 'Orb of Augmentation':
      if (item.rarity !== 'magic')
        return fail('Нужен магический предмет.');

      return add(data, item, random, minimum) ? done('Добавлено свойство.') : fail('Свободного места нет.');
    case 'Regal Orb':
      if (item.rarity !== 'magic')
        return fail('Нужен магический предмет.');

      item.rarity = 'rare';

      return add(data, item, random, minimum) ? done('Предмет стал редким.') : fail('Нет подходящего свойства. Предмет не изменён.');
    case 'Orb of Alchemy':
      if (item.rarity !== 'normal' && item.rarity !== 'magic')
        return fail('Нужен обычный или магический предмет.');

      item.rarity = 'rare';
      item.mods = item.mods.filter(mod => mod.fractured);
      while (item.mods.length < 4 && add(data, item, random, 0));

      return item.mods.length >= 4 ? done('Редкий с четырьмя свойствами.') : fail('Нет подходящего свойства. Предмет не изменён.');
    case 'Exalted Orb': {
      if (item.rarity !== 'rare')
        return fail('Нужен редкий предмет.');

      const affix = side(omens, 'Exaltation', used);
      const count = has('Omen of Greater Exaltation') ? 2 : 1;
      const catalysed = item.quality > 0 && catalysts[item.catalyst] && has('Omen of Catalysing Exaltation');
      let added = 0;

      for (let turn = 0; turn < count; turn++) {
        const options = pool(data, item, undefined, minimum).filter(mod => affix === undefined || mod.affix === affix);
        const matching = options.filter(mod => catalysts[item.catalyst]?.some(tag => mod.tags.includes(tag)));
        // Catalysing Exaltation trades all quality for better odds of the catalyst's type.
        const chosen = catalysed && matching.length && random() < 0.5 + item.quality / 100 ? matching : options;
        if (chosen.length === 0)
          break;

        item.mods.push(make(pickWeighted(data, item.base, chosen, random), random));
        added++;
      }

      if (added === 0)
        return fail('Свободного места для такого свойства нет.');

      if (catalysed)
        item.quality = 0;

      return done(added > 1 ? 'Добавлено два свойства.' : 'Добавлено свойство.');
    }
    case 'Chaos Orb': {
      if (item.rarity !== 'rare')
        return fail('Нужен редкий предмет.');

      const affix = side(omens, 'Erasure', used);
      const removed = remove(item, random, mod => affix === undefined || mod.affix === affix, has('Omen of Whittling'));
      if (removed === undefined)
        return fail('Нечего снимать.');

      return add(data, item, random, minimum) ? done('Одно свойство заменено.') : fail('Нет подходящего свойства. Предмет не изменён.');
    }
    case 'Orb of Annulment': {
      const affix = side(omens, 'Annulment', used);
      const light = has('Omen of Light');

      // Preserve the pre-removal display context: other modifiers and quality can
      // amplify the removed line. Do not reveal the contents of a hidden modifier.
      const before = { ...item, mods: [...item.mods] };
      const removed = remove(item, random, mod => (affix === undefined || mod.affix === affix) && (!light || mod.desecrated === true));
      if (removed === undefined)
        return fail('Нечего снимать.');

      const kind = removed.affix === 'p' ? 'префикс' : 'суффикс';
      const line = removed.hidden ? 'скрытое свойство' : modText(before, removed).replaceAll('\n', ' · ');

      return done(`Снят ${kind}: ${line}`);
    }
    case 'Divine Orb': {
      const blessed = has('Omen of the Blessed');
      const sanctify = item.rarity === 'rare' && has('Omen of Sanctification');
      // The individual effects are documented; avoid inventing how these two omens interact.
      if (blessed && sanctify)
        return fail('Совместное применение Blessed и Sanctification в эмуляторе не проверено.');

      if (blessed) {
        if (!item.base.implicits.some(line => [...line.matchAll(range)].length > 0))
          return fail('В эмуляторе нет изменяемых имплицитов.');

        item.implicitRolls = rollImplicits(item.base, random);

        return done('Переброшены только имплициты.');
      }

      if (item.mods.length === 0)
        return fail('На предмете нет свойств.');

      const modifiers = item.mods.filter(entry => !entry.fractured && !entry.hidden);
      if (sanctify) {
        // 0.5.0 uses the existing values rather than a fresh Divine roll; 1.0 fixes 78–122%.
        // The game does not publish the distribution or rounding details. Preserve the simulator's
        // random-roll approximation while retaining the precision of each existing numeric value.
        const scale = (values: number[]) => {
          const factor = 0.78 + random() * 0.44;

          return values.map(value => {
            const precision = 10 ** (String(value).split('.')[1]?.length ?? 0);

            return Math.round(value * factor * precision) / precision;
          });
        };

        for (const mod of modifiers)
          mod.rolls = scale(mod.rolls);

        // A pasted item may not supply a value for every implicit; do not invent its pre-sanctification roll.
        item.implicitRolls = item.implicitRolls?.map(values => values?.length ? scale(values) : values);
        item.sanctified = true;

        return done('Предмет освящён: больше его не изменить.');
      }

      for (const mod of modifiers)
        mod.rolls = roll(mod.text, random);

      item.implicitRolls = rollImplicits(item.base, random);

      return done('Числа переброшены.');
    }
    case 'Fracturing Orb': {
      const options = item.mods.filter(mod => !mod.desecrated);
      const blocked = blockedCurrency(item, name);
      if (blocked)
        return fail(blocked.ru);

      if (item.rarity !== 'rare')
        return fail('Нужен редкий предмет.');

      if (options.length < 4)
        return fail(`Нужно минимум 4 раскалываемых свойства, сейчас ${options.length}. Desecrated (даже скрытые) не считаются.`);

      const chosen = pick(options, random);
      chosen.fractured = true;
      chosen.origin = [...chosen.origin ?? [], 'Fracturing Orb'];

      return done('Свойство закреплено навсегда.');
    }
    case 'Orb of Chance':
      if (item.rarity !== 'normal')
        return fail('Нужен обычный (белый) предмет.');

      return fail('Orb of Chance не моделируется: нет проверенных шансов для этой базы. Предмет не изменён.');
    case 'Vaal Orb': {
      item.corrupted = true;
      const outcome = Math.floor(random() * 4);
      if (item.rarity === 'unique' && outcome === 1) {
        divineBeyond(item, random);

        return done('Порча: значения переброшены, могут выйти за диапазон. Шансы исходов приняты равными.');
      }

      if (item.rarity === 'unique' && outcome === 2 && ['Wand', 'Staff'].includes(cls)) {
        item.quality = Math.max(item.quality, 21 + Math.floor(random() * 3));

        return done(`Порча: качество ${item.quality}%.`);
      }

      if (outcome === 1 && item.rarity === 'rare' && remove(item, random, () => true)) {
        add(data, item, random, 0);

        return done('Порча: одно свойство заменено.');
      }

      if (outcome === 2 && (martial.includes(cls) || armours.includes(cls))) {
        item.sockets.push(null);

        return done('Порча: появилось гнездо.');
      }

      if (outcome === 3) {
        const options = pool(data, { ...item, mods: [] }, 's').filter(mod => mod.level <= 45);
        if (options.length) {
          item.enchant = modText(item, make(pick(options, random), random));

          return done('Порча: добавилось зачарование.');
        }
      }

      return done('Порча: ничего не изменилось.');
    }
    case 'Mirror of Kalandra':
      if (item.rarity === 'unique')
        return fail('Уникальные предметы не копируются.');

      item.mirrored = true;

      return done('Получена зеркальная копия: её изменить нельзя.');
    case 'Artificer\'s Orb': {
      if (![...martial, ...armours, 'Wand', 'Staff'].includes(cls))
        return fail('Гнёзда бывают у оружия и брони.');

      if (item.sockets.length >= socketLimit(cls))
        return fail('Больше гнёзд не добавить.');

      item.sockets.push(null);

      return done('Добавлено гнездо.');
    }
    case 'Perfect Flux':
      return fail('Perfect Flux меняет уровень умений, в мастерской его нет.');
  }

  return applyOther(data, source, name, omens, random, socket);
}
