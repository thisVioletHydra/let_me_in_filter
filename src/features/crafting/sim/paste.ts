// An item copied from the trade site or from the game (Ctrl+C) read back into an emulator item.
import type { Augment, Base, CraftData, PoolMod } from './data.ts';
import type { Item, Mod } from './item.ts';

import { markMod, marksFor } from './blood.ts';
import { augmentEffect } from './data.ts';
import { socketLimit } from './gear.ts';
import { affixLimit, amplifies, maxQuality, range } from './item.ts';
import { readOrigins } from './origin.ts';
import { localPaste } from './paste-local.ts';
import { parseUnique } from './paste-unique.ts';
import { pastedRarity } from './paste-rarity.ts';
import { cutBlocks, implicitTaker, isLabel, itemLines, plainLine, readBlocks, shapeOf } from './paste-blocks.ts';

export type Pasted = { item: Item, unknown: string[], skipped: string[] };

type Line = { text: string, mark: string, bonded: boolean, afterBonded: boolean };
type Part = { shape: string, spans: [number, number][] };

const numbers = /\d+(?:\.\d+)?/gu;
const valuesOf = (text: string) => [...text.matchAll(numbers)].map(found => Number(found[0]));
// Lines that describe the item, not its modifiers.
const header = /^(?:Has \d+ Charm Slots?$|-{3,}|\{.*\}|\(.*\)|(?:Item Class|Rarity|Requires|Requirements|Level|Str|Dex|Int|Sockets|Armour|Evasion Rating|Evasion|Energy Shield|Quality|Item Level|Physical Damage|Elemental Damage|Fire Damage|Cold Damage|Lightning Damage|Chaos Damage|Critical Hit Chance|Attacks per Second|Weapon Range|Reload Time|Block chance|Spirit|Note|Stack Size)(?:\s*\(.*\))?:.*|Corrupted|Mirrored|Sanctified|Fractured Item)$/iu;

function findBase(data: CraftData, lines: string[]): Base | undefined {
  // The site glues the name of a rare item to its base, so the base is looked up inside the line.
  // «Item Class: Rings» is not the base «Ring»: the class lines are left out and the name must end there.
  for (const line of lines.filter(entry => !/^(?:Item Class|Rarity):/iu.test(entry))) {
    const found = data.bases.filter(base => line.includes(base.name) && !/^[a-z]/iu.test(line.slice(line.indexOf(base.name) + base.name.length))).sort((a, b) => b.name.length - a.name.length)[0];
    if (found)
      return found;
  }

  return undefined;
}

// «18(17-19)%» of the advanced copy keeps the rolled number only; marks such as «(rune)» are remembered.
function read(data: CraftData, lines: string[]): { read: Line[], skipped: string[] } {
  const found: Line[] = [];
  const skipped: string[] = [];
  let afterBonded = false;

  for (const raw of lines) {
    const mark = /\((rune|implicit|enchant|desecrated|fractured|crafted)\)$/iu.exec(raw)?.[1]?.toLowerCase() ?? '';
    const text = plainLine(raw).replace(/\s*\((?:rune|implicit|enchant|desecrated|fractured|crafted)\)$/iu, '').replace(/(\d)\(-?[\d.]+-[\d.]+\)/gu, '$1');
    const bonded = text.startsWith('Bonded:');
    afterBonded ||= bonded;
    // The totals the trade site adds under the item are not modifiers of it.
    if (/\btotal\b/iu.test(text))
      skipped.push(text);
    else if (!header.test(text) && !isLabel(data, text))
      found.push({ text, mark, bonded, afterBonded });
  }

  return { read: found, skipped };
}

// One augment, or two equal ones shown as their sum.
function augmentsFor(data: CraftData, cls: string, text: string): Augment[] {
  for (const times of [1, 2]) {
    for (const augment of data.augments) {
      const lines = augmentEffect(augment, cls)?.text.split('\n') ?? [];
      const same = lines.some(line => shapeOf(line) === shapeOf(text) && valuesOf(line).map(value => value * times).join() === valuesOf(text).join());
      if (same)
        return Array<Augment>(times).fill(augment);
    }
  }

  return [];
}

function partsOf(mod: { text: string }): Part[] {
  return mod.text.split('\n').map(line => ({
    shape: shapeOf(line),
    spans: [...line.matchAll(/\((-?\d+(?:\.\d+)?)[—–-](-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/gu)].map(([whole, low, high]): [number, number] => low === undefined ? [Number(whole), Number(whole)] : [Number(low), Number(high)]),
  }));
}

type Candidate = { mod: PoolMod & { crafted?: boolean }, parts: Part[] };

// The set of modifiers whose ranges add up to every line: a hybrid and a plain one can share a line on the site.
function solve(wanted: { shape: string, values: number[] }[], pool: Candidate[], chosen: Candidate[], base: Base, sockets: string[]): Candidate[] | undefined {
  const sum = (shape: string, index: number, side: 0 | 1) => chosen.reduce((total, entry) => total + entry.parts.filter(part => part.shape === shape).reduce((part, found) => part + (found.spans[index]?.[side] ?? 0), 0), 0);
  const open = wanted.find(line => line.values.some((value, index) => value < sum(line.shape, index, 0) || value > sum(line.shape, index, 1)) || !chosen.some(entry => entry.parts.some(part => part.shape === line.shape)));
  if (open === undefined)
    return chosen;

  const over = open.values.some((value, index) => value < sum(open.shape, index, 0));
  const limits = { base, sockets, rarity: 'rare' as const };
  if (over || chosen.length >= affixLimit(limits, 'p') + affixLimit(limits, 's'))
    return undefined;

  const options = pool.filter(entry => entry.parts.some(part => part.shape === open.shape)
    && !chosen.some(other => other.mod.group === entry.mod.group)
    && chosen.filter(other => other.mod.affix === entry.mod.affix).length < affixLimit(limits, entry.mod.affix));

  for (const option of options) {
    const found = solve(wanted, pool, [...chosen, option], base, sockets);
    if (found)
      return found;
  }

  return undefined;
}

// Splits the number of each line between the modifiers that give it.
function rolled(chosen: Candidate[], wanted: { shape: string, values: number[] }[]): Mod[] {
  const left = new Map(wanted.map(line => [line.shape, line.values.map((value, index) => value - chosen.reduce((total, entry) => total + entry.parts.filter(part => part.shape === line.shape).reduce((part, found) => part + (found.spans[index]?.[0] ?? 0), 0), 0))]));

  return chosen.map(({ mod, parts }) => {
    const rolls = parts.flatMap((part) => {
      const spare = left.get(part.shape)!;

      return part.spans.flatMap(([low, high], index) => {
        const extra = Math.min(high - low, spare[index] ?? 0);
        spare[index] = (spare[index] ?? 0) - extra;

        return high === low ? [] : [Math.round((low + extra) * 10) / 10];
      });
    });

    return { affix: mod.affix, group: mod.group, text: mod.text, ru: mod.ru, level: mod.level, tags: mod.tags, rolls, desecrated: mod.abyss || undefined, crafted: mod.crafted };
  });
}

// The copy shows the numbers already made stronger by «Modifier magnitudes»: the rolled ones are read back.
function unamplified(data: CraftData, lines: Line[], base: Base): Line[] {
  const implicits = implicitTaker(base);
  const found = lines.flatMap(line => amplifies(line.text) ? [{ kind: amplifies(line.text)!, factor: 1 + (valuesOf(line.text)[0] ?? 0) / 100 }] : []);
  if (found.length === 0)
    return lines;

  return lines.map((line) => {
    if (implicits.take(line.text))
      return line;

    const tags = [...data.mods, ...data.grown].filter(mod => mod.text.split('\n').some(text => shapeOf(text) === shapeOf(line.text))).flatMap(mod => mod.tags);
    const factor = found.reduce((total, entry) => tags.includes(entry.kind) && line.mark !== 'implicit' && !amplifies(line.text) ? total * entry.factor : total, 1);

    return factor === 1 ? line : { ...line, text: line.text.replace(numbers, value => String(Math.ceil(Number(value) / factor - 1e-6))) };
  });
}

function explicit(data: CraftData, base: Base, level: number, lines: Line[], sockets: string[] = []): { mods: Mod[], unknown: string[] } {
  const rolls = data.mods.filter(mod => mod.level <= level && (mod.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0);
  // Jewellery may also carry what only the Genesis Tree gives: tried after everything that rolls.
  const grown = ['Ring', 'Amulet', 'Belt'].includes(base.cls) ? data.grown.filter(mod => mod.level <= level).map(mod => ({ ...mod, spawn: [] })) : [];
  // Higher tiers and ordinary modifiers are tried first.
  const pool = [...rolls.sort((a, b) => Number(a.abyss ?? false) - Number(b.abyss ?? false) || b.level - a.level), ...grown.sort((a, b) => b.level - a.level)].map(mod => ({ mod, parts: partsOf(mod) }));
  // An alloy or essence line is nowhere among the rolled ones: tried only for a line nothing else gives.
  const given = new Set(pool.flatMap(entry => entry.parts.map(part => part.shape)));

  for (const effect of data.essences.flatMap(essence => essence.effects)) {
    const mod = effect.affix === null ? undefined : { ...effect, affix: effect.affix, level: 0, spawn: [], crafted: true };
    if (mod && !partsOf(mod).some(part => given.has(part.shape)))
      pool.push({ mod, parts: partsOf(mod) });
  }

  const have = new Set(lines.map(line => shapeOf(line.text)));
  const usable = pool.filter(entry => entry.parts.every(part => have.has(part.shape)));
  const unknown: string[] = [];
  let wanted = lines.map(line => ({ shape: shapeOf(line.text), values: valuesOf(line.text), text: line.text }));
  wanted = wanted.filter((line) => {
    const known = usable.some(entry => entry.parts.some(part => part.shape === line.shape));
    if (known === false)
      unknown.push(line.text);

    return known;
  });

  // A line nothing can reach is set aside, the rest is read without it.
  for (;;) {
    const found = solve(wanted, usable, [], base, sockets);
    if (found)
      return { mods: rolled(found, wanted), unknown };

    const reachable = wanted.findIndex(line => !solve([line], usable.filter(entry => entry.parts.length === 1), [], base, sockets));
    unknown.push(...wanted.splice(Math.max(0, reachable), 1).map(line => line.text));
  }
}

function unique(data: CraftData, base: Base, lines: string[]): Pasted {
  const read = parseUnique(data, base, lines);

  return { ...read, item: readOrigins(data, read.item) };
}

export function parseItem(data: CraftData, source: string): Pasted | string {
  const lines = localPaste(data, itemLines(source));
  if (typeof lines === 'string')
    return lines;

  const base = findBase(data, lines);
  if (base === undefined)
    return 'Не нашёл базу: вставь название базы на русском или английском либо скопируй вещь в игре через Ctrl+C.';

  // The imported mark can occupy either affix. Refuse instead of silently dropping it or inventing a side.
  if (lines.some(line => /^(?:Bears the )?Mark of the Abyssal Lord(?: \((?:crafted|fractured)\))?$/iu.test(plainLine(line))))
    return 'Импорт предмета с Mark of the Abyssal Lord пока не поддерживается: метка потеряется. Создай её в мастерской.';

  if (lines.some(line => /^Upgrading Forgemark$/iu.test(plainLine(line))))
    return 'Импорт нераскрытой Upgrading Forgemark не поддерживается: неизвестно исходное свойство.';

  if (lines.some(line => /^Rarity:\s*Unique/iu.test(line)))
    return unique(data, base, lines);

  const numberOf = (pattern: RegExp) => Number(lines.map(line => pattern.exec(line)?.[1]).find(Boolean) ?? 0);
  const level = numberOf(/^Item Level:\s*(\d+)/iu) || 82;
  // Everything above the base line is the class, the rarity and the name.
  const start = lines.findIndex(line => line.includes(base.name) && !/^(?:Item Class|Rarity):/iu.test(line));
  const { blocks, rest: body } = cutBlocks(lines.slice(start + 1));
  const { read: shown, skipped } = read(data, body);
  const all = unamplified(data, shown, base);
  const fits = (line: Line) => augmentsFor(data, base.cls, line.text);
  const sockets: string[] = [];
  const unknown: string[] = [];
  const rest: Line[] = [];
  let enchant: string | undefined;
  const seen = new Set<string>();
  const beforeBonded = all.some(line => line.bonded);
  const implicits = implicitTaker(base);

  for (const line of all) {
    if (line.bonded) {
      skipped.push(line.text);
      continue;
    }

    // A marked line says itself what it is; an unmarked copy puts the implicit first.
    if (line.mark === 'implicit') {
      implicits.take(line.text);
      continue;
    }

    if (line.mark === '' && implicits.take(line.text))
      continue;

    if (line.mark === 'enchant') {
      enchant = line.text;
      continue;
    }

    const augments = line.mark === 'rune' || line.mark === '' ? fits(line) : [];
    // The site lists rune lines above the «Bonded» ones; without them a line is a rune when no modifier reads it.
    const rune = augments.length && (line.mark === 'rune' || (beforeBonded ? !line.afterBonded : explicit(data, base, level, [line]).mods.length === 0));
    if (rune) {
      sockets.push(...augments.map(augment => augment.name));
      continue;
    }

    // A line said twice is the total repeated under the item.
    if (seen.has(line.text)) {
      skipped.push(line.text);
      continue;
    }

    seen.add(line.text);
    rest.push(line);
  }

  // A Bloodmark sits among the suffixes, but comes from a list of its own.
  const marks: Mod[] = [];
  const plain = rest.filter((line) => {
    const mark = marksFor(data, base).find(entry => shapeOf(entry.text) === shapeOf(line.text) && partsOf(entry)[0]!.spans.every(([low, high], index) => valuesOf(line.text)[index]! >= Math.min(low, high) && valuesOf(line.text)[index]! <= Math.max(low, high)));
    if (mark === undefined || marks.length)
      return true;

    const spans = [...mark.text.matchAll(range)];
    marks.push(markMod(mark, spans.length ? valuesOf(line.text).slice(0, spans.length) : []));

    return false;
  });
  const found = explicit(data, base, level, plain, sockets);
  found.mods.push(...marks);

  for (const line of rest) {
    const shape = shapeOf(line.text);
    const mod = found.mods.find(entry => entry.text.split('\n').some(text => shapeOf(text) === shape));
    if (mod && line.mark === 'fractured')
      mod.fractured = true;

    if (mod && line.mark === 'desecrated')
      mod.desecrated = true;
  }

  const named = readBlocks(data, base, blocks);
  found.mods.push(...named.mods);
  unknown.push(...found.unknown, ...named.unknown);

  const rarity = pastedRarity(data, base, level, lines, start, found.mods, unknown);
  const item: Item = { base, level, rarity, mods: found.mods, quality: 0, catalyst: '', sockets: [...sockets], implicitRolls: implicits.rolls, grant: implicits.grant(), enchant, corrupted: lines.includes('Corrupted') || undefined, mirrored: lines.includes('Mirrored') || undefined, sanctified: lines.includes('Sanctified') || undefined };
  item.quality = Math.min(maxQuality(item), numberOf(/^Quality[^:]*:\s*\+(\d+)%/iu));
  // The copy shows every socket the item has, more than a fresh one would get.
  const holes = lines.map(line => /^Sockets:\s*(.+)$/iu.exec(line)?.[1]).find(Boolean)?.trim().split(/\s+/u).length ?? 0;
  while (item.sockets.length < Math.max(holes, socketLimit(base.cls)))
    item.sockets.push(null);

  return { item: readOrigins(data, item), unknown, skipped };
}
