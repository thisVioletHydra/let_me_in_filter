// Everything that is not an orb: quality, abyss bones, fluxes, essences and augments.
import { armours, augmentEffect, casterWeapons, fits, jewellery, martial } from './data.ts';
import type { CraftData } from './data.ts';
import { catalysts, maxQuality, pick, remove, roll, room, side } from './item.ts';
import { applyVial, vialClasses } from './blood.ts';
import { applyForge, bench, forgeItems, rawBloodstone, reforge } from './forge.ts';
import { isBound } from './bound.ts';
import { transform } from './transform.ts';
import type { Item, Random, Result } from './item.ts';

export const qualityCurrency: Record<string, string[]> = { 'Blacksmith\'s Whetstone': martial, 'Arcanist\'s Etcher': casterWeapons, 'Armourer\'s Scrap': armours };
export const infusers: Record<string, string[]> = { 'Vaal Catalysing Infuser': jewellery, 'Vaal Blacksmith\'s Infuser': martial, 'Vaal Armourer\'s Infuser': armours, 'Vaal Arcanist\'s Infuser': casterWeapons };
const bones: Record<string, string[]> = { Jawbone: [...martial, ...casterWeapons, 'Quiver'], Rib: armours, Collarbone: [...jewellery, 'Belt'] };
const elements: Record<string, string> = { 'Blazing Flux': 'Fire', 'Chilling Flux': 'Cold', 'Crackling Flux': 'Lightning' };

export function applyOther(data: CraftData, source: Item, name: string, omens: string[], random: Random, socket?: number): Result {
  const item = structuredClone(source);
  const used: string[] = [];
  const fail = (message: string): Result => ({ item: source, message, ok: false, used: [] });
  const done = (message: string): Result => ({ item, message, ok: true, used });
  const cls = item.base.cls;

  if (name === rawBloodstone)
    return fail('Только на самоцветы: их в эмуляторе пока нет');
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

  const bone = /^(Gnawed|Preserved|Ancient|Altered) (Jawbone|Rib|Collarbone)$/u.exec(name);
  if (bone) {
    const [, age, kind] = bone;
    if (!bones[kind!]!.includes(cls))
      return fail('Эта кость не для такого предмета.');
    if (item.rarity !== 'rare')
      return fail('Нужен редкий предмет.');
    if (item.mods.some(mod => mod.desecrated))
      return fail('Desecrated свойство может быть только одно.');
    if (age === 'Gnawed' && item.level > 64)
      return fail('Gnawed кости работают до уровня предмета 64.');
    let affix = side(omens, 'Necromancy', used);
    const full = item.mods.length >= 6 || (affix !== undefined && !room(item, affix));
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

  if (elements[name]) {
    const to = elements[name];
    const from = new RegExp(`(Fire|Cold|Lightning) Resistance`, 'u');
    const options = item.mods.filter(mod => !mod.fractured && from.test(mod.text) && !mod.text.includes(`${to} Resistance`));
    if (options.length === 0)
      return fail('Нет подходящего сопротивления.');
    const mod = pick(options, random);
    mod.text = mod.text.replace(from, `${to} Resistance`);
    mod.group = `${to}Resistance`;
    mod.ru = data.mods.find(entry => entry.group === mod.group && entry.ru !== undefined && entry.level === mod.level)?.ru;
    mod.tags = ['elemental', 'resistance', to.toLowerCase()];

    return done('Сопротивление сменило стихию.');
  }

  const essence = data.essences.find(entry => entry.name === name);
  if (essence) {
    const effect = essence.effects.find(entry => fits(entry.on, cls));
    if (effect === undefined)
      return fail('Эта эссенция не для такого предмета.');
    if (item.rarity !== (essence.upgrade ? 'magic' : 'rare'))
      return fail(essence.upgrade ? 'Нужен магический предмет.' : 'Нужен редкий предмет.');
    if (item.mods.some(mod => mod.crafted))
      return fail('Свойство от эссенции или сплава может быть только одно.');
    let affix = effect.affix ?? undefined;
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
    }
    item.mods = item.mods.filter(mod => mod.group !== effect.group);
    const text = effect.text.replace('Strength, Dexterity or Intelligence', () => pick(['Strength', 'Dexterity', 'Intelligence'], random));
    item.mods.push({ affix, group: effect.group, text, ru: effect.ru, level: 0, tags: effect.tags, rolls: roll(text, random), crafted: true, ...essence.fractured ? { fractured: true } : {} });

    return done('Добавлено гарантированное свойство.');
  }

  const augment = data.augments.find(entry => entry.name === name);
  if (augment) {
    const effect = augmentEffect(augment, cls);
    if (effect === undefined)
      return fail('Это не вставить в такой предмет.');
    if (item.sockets.length === 0)
      return fail('Нет гнезда: сначала Artificer\'s Orb.');
    // Without a chosen socket only an empty one is filled: nothing is replaced unasked.
    const target = socket ?? item.sockets.indexOf(null);
    if (target < 0)
      return fail('Пустых гнёзд нет: нажми на то гнездо, вставку в котором заменить.');
    const old = item.sockets[target];
    if (old && isBound(old))
      return fail(`${old} не заменить: эта вставка остаётся в гнезде навсегда.`);
    item.sockets[target] = name;
    const rewritten = transform(data, item, name, random);
    if (rewritten)
      return done(`Вставлено в гнездо, свойств переписано: ${rewritten}.`);
    if (old)
      return done(`${old} уничтожена, вставлено новое.`);

    return done('Вставлено в гнездо.');
  }

  return fail('В эмуляторе это пока не работает.');
}
