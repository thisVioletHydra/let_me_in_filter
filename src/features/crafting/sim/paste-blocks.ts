// The advanced copy of the game (Ctrl+Alt+C) names every modifier in braces: prefix or suffix, fractured, crafted.
import type { Affix, Base, CraftData, PoolMod } from './data.ts';
import type { Mod } from './item.ts';

import { markMod, marksFor } from './blood.ts';
import { fits } from './data.ts';
import { forgeLine, isMark } from './forge.ts';
import { range } from './item.ts';

type Block = { affix: Affix, marks: string, lines: string[] };

const header = /^\{\s*((?:(?:Fractured|Crafted|Desecrated) )*)(Prefix|Suffix) Modifier\b.*\}$/iu;
const printedRange = /(\d)\((-?[\d.]+)-(-?[\d.]+)\)/gu;
const numbers = /\d+(?:\.\d+)?/gu;
const spanned = /\((-?\d+(?:\.\d+)?)[—–-](-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/gu;
export const plainLine = (text: string) => text.replace(/\s*[—–]\s*Unscalable Value$/iu, '');
export const shapeOf = (text: string) => text.toLowerCase().replace(range, '#').replace(numbers, '#').replace(/\s+/gu, ' ').trim();

// Cuts the named blocks out of the text; the rest is read as a plain copy.
export function cutBlocks(lines: string[]): { blocks: Block[], rest: string[] } {
  const blocks: Block[] = [];
  const rest: string[] = [];
  let open: Block | undefined;

  for (const line of lines) {
    const found = header.exec(line);
    if (found) {
      open = { affix: found[2]!.toLowerCase() === 'prefix' ? 'p' : 's', marks: found[1]!.toLowerCase(), lines: [] };
      blocks.push(open);
    } else if (line.startsWith('{') || line.startsWith('---')) {
      open = undefined;
      rest.push(line);
    } else if (open) {
      open.lines.push(plainLine(line));
    } else {
      rest.push(line);
    }
  }

  return { blocks, rest };
}

// How well the text of a modifier reads the block: -1 is not at all, more printed ranges alike is better.
function score(text: string, lines: string[]): { score: number, rolls: number[] } {
  const own = text.split('\n');
  const rolls: number[] = [];
  let alike = 0;
  if (own.length !== lines.length)
    return { score: -1, rolls };

  for (const line of lines) {
    const printed = [...line.matchAll(printedRange)];
    const bare = line.replace(printedRange, '$1');
    const match = own.find(entry => shapeOf(entry) === shapeOf(bare));
    if (match === undefined)
      return { score: -1, rolls };

    const values = [...bare.matchAll(numbers)].map(found => Number(found[0]));

    for (const [index, [whole, low, high]] of [...match.matchAll(spanned)].entries()) {
      const value = values[index]!;
      const from = Number(low ?? whole);
      const to = Number(high ?? whole);
      if (value < Math.min(from, to) || value > Math.max(from, to))
        return { score: -1, rolls };

      if (low !== undefined) {
        rolls.push(value);
        alike += printed.some(([, , start, end]) => Number(start) === from && Number(end) === to) ? 1 : 0;
      }
    }
  }

  return { score: alike, rolls };
}

function candidates(data: CraftData, base: Base, block: Block): Omit<PoolMod, 'spawn'>[] {
  const rolled = data.mods.filter(mod => mod.affix === block.affix && (mod.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0);
  const grown = base.cls === 'Ring' || base.cls === 'Amulet' || base.cls === 'Belt' ? data.grown.filter(mod => mod.affix === block.affix) : [];
  const essences = data.essences.flatMap(entry => entry.effects).flatMap(effect => fits(effect.on, base.cls) && (effect.affix === null || effect.affix === block.affix) ? [{ ...effect, affix: block.affix, level: 0 }] : []);

  return block.marks.includes('crafted') ? [...essences, ...rolled, ...grown] : [...rolled, ...grown, ...essences];
}

function readBlock(data: CraftData, base: Base, block: Block, index: number): Mod | undefined {
  const [first = ''] = block.lines;
  if (isMark(first))
    return forgeLine(block.affix, first, index);

  let best: { mod: Omit<PoolMod, 'spawn'>, score: number, rolls: number[] } | undefined;

  for (const mod of candidates(data, base, block)) {
    const read = score(mod.text, block.lines);
    if (read.score >= 0 && read.score > (best?.score ?? -1))
      best = { mod, ...read };
  }

  const flags = { fractured: block.marks.includes('fractured') || undefined, crafted: block.marks.includes('crafted') || undefined, desecrated: block.marks.includes('desecrated') || undefined };
  if (best) {
    const { affix, group, text, ru, level, tags } = best.mod;

    return { affix, group, text, ru, level, tags, rolls: best.rolls, ...flags };
  }

  const line = block.lines.join('\n').replace(printedRange, '$1');
  const mark = block.affix === 's' ? marksFor(data, base).find(entry => shapeOf(entry.text) === shapeOf(line)) : undefined;
  if (mark === undefined)
    return undefined;

  return { ...markMod(mark, [...line.matchAll(numbers)].map(found => Number(found[0])).slice(0, [...mark.text.matchAll(range)].length)), ...flags };
}

export function readBlocks(data: CraftData, base: Base, blocks: Block[]): { mods: Mod[], unknown: string[] } {
  const mods: Mod[] = [];
  const unknown: string[] = [];

  for (const block of blocks) {
    const mod = readBlock(data, base, block, mods.length);
    if (mod)
      mods.push(mod);
    else
      unknown.push(...block.lines);
  }

  return { mods, unknown };
}

// Selecting a trade listing can include Markdown escapes, seller details and computed totals.
// Only trim a recognised footer; an unrecognised modifier inside the item must still warn.
export function itemLines(source: string): string[] {
  const lines = source.split('\n').map(line => line.trim()).filter(Boolean);
  while (lines[0] === '\\')
    lines.shift();

  const footer = lines.findIndex(line => /^(?:Note:\s*)?\\?~(?:b\/o|price)\s|^Asking Price:/iu.test(line));
  if (footer === -1)
    return lines;

  let end = footer;
  // The rendered trade card sometimes puts its derived stats just before the asking price.
  while (end > 0 && /^(?:Energy Shield|Armour|Evasion Rating|Block Chance)\s*\d+(?:[.,]\d+)?%?$/iu.test(lines[end - 1]!))
    end--;

  return lines.slice(0, end);
}

// The kind of the item («Ring», «Body Armour») and the seller's price («~b/o 1 chaos») are not modifiers.
export function isLabel(data: CraftData, line: string): boolean {
  return line.startsWith('~') || data.bases.some(base => base.cls === line);
}

// The implicits of the base take one line each: a second line saying the same is an ordinary modifier.
// The number the line shows is the one the item rolled.
const slot = /\((-?\d+(?:\.\d+)?)[—–-](-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/gu;

export function implicitTaker(base: Base) {
  const open = base.implicits.map(entry => ({ shape: shapeOf(entry), slots: [...entry.matchAll(slot)].map(found => found[1] !== undefined), taken: false }));
  const rolls: (number[] | undefined)[] = base.implicits.map(() => undefined);
  let grant: number | undefined;
  const take = (line: string): boolean => {
    // The game writes the level of a granted skill; the base names the skill alone.
    const text = line.replace(/^(Grants Skill: )Level \d+ /u, '$1');
    const chosen = base.grants?.findIndex(skill => text === `Grants Skill: ${skill.en}`) ?? -1;
    if (chosen !== -1 && open[0]!.taken === false) {
      open[0]!.taken = true;
      grant = chosen;

      return true;
    }

    const at = open.findIndex(entry => entry.taken === false && entry.shape === shapeOf(text));
    if (at === -1)
      return false;

    open[at]!.taken = true;
    const values = [...text.matchAll(numbers)].map(found => Number(found[0]));
    rolls[at] = values.filter((_, index) => open[at]!.slots[index]);

    return true;
  };

  return { take, rolls, grant: () => grant };
}
