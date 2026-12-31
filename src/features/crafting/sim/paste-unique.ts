// A pasted unique: its name, lines, values and ranges as written; the lore at the end is kept apart.
import type { Augment, Base, CraftData } from './data.ts';
import type { Item, Mod } from './item.ts';

import { implicitTaker, isLabel, plainLine, shapeOf } from './paste-blocks.ts';
import { effectIn, uniqueMod } from './unique.ts';

const service = /^(?:\{.*\}|\(.*\)|(?:Item Class|Rarity|Requires|Requirements|Level|Str|Dex|Int|Sockets|Armour|Evasion Rating|Evasion|Energy Shield|Quality|Item Level|Physical Damage|Elemental Damage|Fire Damage|Cold Damage|Lightning Damage|Chaos Damage|Critical Hit Chance|Attacks per Second|Weapon Range|Reload Time|Block chance|Spirit|Note|Stack Size)(?:\s*\(.*\))?:.*|Corrupted|Mirrored|Sanctified|Unidentified|.*\btotal\b.*)$/iu;
const tag = /\s*\((rune|implicit|enchant)\)$/iu;
const lore = /^["—–]|^- |["”]$/u;

// Sections of the copy, cut by the dashed lines; a copy without them is one section.
function sections(lines: string[]): string[][] {
  const found: string[][] = [[]];

  for (const line of lines) {
    if (/^-{3,}$/u.test(line))
      found.push([]);
    else
      found.at(-1)!.push(line);
  }

  return found.filter(section => section.length);
}

export function parseUnique(data: CraftData, base: Base, lines: string[]): { item: Item, unknown: string[], skipped: string[] } {
  const rarity = lines.findIndex(line => /^Rarity:\s*Unique/iu.test(line));
  const first = lines[rarity + 1]!;
  const name = first.replace(base.name, '').trim() || first;
  const start = lines.findIndex((line, index) => index > rarity && line.includes(base.name));
  const all = sections(lines.slice(start + 1));
  const advanced = lines.some(line => /^\{.*Modifier.*\}$/u.test(line));
  const mods: Mod[] = [];
  const sockets: string[] = [];
  const skipped: string[] = [];
  const flavour: string[] = [];
  let enchant: string | undefined;
  let done = false;
  const augmentOf = (text: string): Augment | undefined => data.augments.find(augment => augment.effects.some(effect => shapeOf(effect.text) === shapeOf(text)));
  const implicits = implicitTaker(base);
  const ownImplicit = (text: string, mark: string | undefined, kind: string) => {
    const taken = implicits.take(text.replace(/(\d)\(-?[\d.]+-[\d.]+\)/gu, '$1'));

    return mark === 'implicit' || /Implicit/iu.test(kind) || (mark === undefined && taken);
  };
  const isLore = (text: string, kind: string) => done || (advanced ? kind === '' : lore.test(text));

  for (const section of all) {
    let kind = '';
    let took = false;

    for (const raw of section) {
      const header = /^\{\s*(.*?Modifier)\b.*\}$/iu.exec(raw)?.[1];
      if (header !== undefined)
        kind = header;

      const mark = tag.exec(raw)?.[1]?.toLowerCase();
      const text = plainLine(raw).replace(tag, '');
      if (service.test(text) || isLabel(data, text))
        continue;

      if (isLore(text, kind)) {
        flavour.push(text);
        continue;
      }

      const bare = text.replace(/(\d)\(-?[\d.]+-[\d.]+\)/gu, '$1');
      if (mark === 'enchant' || /Enchant/iu.test(kind))
        enchant = bare;
      else if (mark === 'rune') {
        const augment = augmentOf(bare);
        if (augment !== undefined)
          sockets.push(augment.name);
      } else if (ownImplicit(bare, mark, kind) === false) {
        mods.push(uniqueMod(text, /Vaal/iu.test(kind)));
        took = true;
      }
    }

    // What follows the properties of a plain copy is the lore of the item.
    done ||= took && !advanced;
  }

  const quality = Number(lines.map(line => /^Quality[^:]*:\s*\+(\d+)%/iu.exec(line)?.[1]).find(Boolean) ?? 0);
  const holes = lines.map(line => /^Sockets:\s*(.+)$/iu.exec(line)?.[1]).find(Boolean)?.trim().split(/\s+/u).length ?? 0;
  const level = Number(lines.map(line => /^Item Level:\s*(\d+)/iu.exec(line)?.[1]).find(Boolean) ?? 82);
  const item: Item = { base, level, name, flavour: flavour.join('\n') || undefined, rarity: 'unique', mods, quality, catalyst: '', sockets: [], implicitRolls: implicits.rolls, grant: implicits.grant(), enchant, corrupted: lines.includes('Corrupted') || undefined, mirrored: lines.includes('Mirrored') || undefined };
  item.sockets = sockets.filter(augment => effectIn(item, data.augments.find(entry => entry.name === augment)));
  while (item.sockets.length < holes)
    item.sockets.push(null);

  return { item, unknown: [], skipped };
}
