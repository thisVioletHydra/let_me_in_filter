// What the card's numbers come to: the base, the local properties rolled on it and its quality.
// Quality multiplies on its own, after the «increased» lines are summed (checked against PoE2DB uniques).
import type { CraftData } from './data.ts';
import type { Item } from './item.ts';

import { effectIn } from './unique.ts';
import { casterWeapons } from './data.ts';
import { modText, range, implicitText } from './item.ts';

type Damage = { type: 'Physical' | 'Fire' | 'Cold' | 'Lightning' | 'Chaos', min: number, max: number };
type Stats =
  | { kind: 'weapon', damage: Damage[], aps: number, crit: number, dps: number, physical: number }
  | { kind: 'armour', armour: number, evasion: number, shield: number };

// Every local line on the item: rolled modifiers, runes in the sockets and the base's own.
function lines(data: CraftData, item: Item): string[] {
  const middle = (text: string) => text.replace(range, (_, low: string, high: string) => String((Number(low) + Number(high)) / 2));
  const runes = item.sockets.flatMap((name) => {
    const rune = data.augments.find(entry => entry.name === name);

    return effectIn(item, rune)?.text ?? [];
  });

  return [...item.base.implicits.map((_, index) => middle(implicitText(item, index))), ...item.mods.filter(mod => !mod.hidden).map(mod => modText(item, mod)), ...runes]
    .flatMap(text => text.split('\n'));
}

function total(list: string[], pattern: RegExp): number {
  return list.reduce((sum, line) => sum + Number(pattern.exec(line)?.[1] ?? 0), 0);
}
function added(list: string[], type: string): [number, number] {
  const pattern = new RegExp(`^Adds (\\d+) to (\\d+) ${type} Damage$`, 'u');

  return list.reduce<[number, number]>(([min, max], line) => {
    const found = pattern.exec(line);

    return found ? [min + Number(found[1]), max + Number(found[2])] : [min, max];
  }, [0, 0]);
}

export function itemStats(data: CraftData, item: Item): Stats | undefined {
  const base = item.base.stats;
  if (base === undefined || casterWeapons.includes(item.base.cls))
    return undefined;

  const list = lines(data, item);
  const quality = 1 + (item.catalyst ? 0 : item.quality) / 100;
  if (base.time) {
    const increased = total(list, /^(\d+)% increased Physical Damage$/u);
    // Some bases carry elemental damage of their own, or turn part of the physical into it.
    const [low, high] = added(list, 'Physical');
    const scale = (1 + increased / 100) * quality;
    const physical = [((base.damage?.[0] ?? 0) + low) * scale, ((base.damage?.[1] ?? 0) + high) * scale];
    const share = (base.convert ?? []).reduce((sum, entry) => sum + entry.percent / 100, 0);
    const damage = (['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'] as const).map((type) => {
      let [min, max] = added(list, type);
      if (type === 'Physical') {
        min = Math.round(physical[0]! * (1 - share));
        max = Math.round(physical[1]! * (1 - share));
      } else {
        const own = base.added?.find(entry => entry.type === type.toLowerCase());
        const moved = (base.convert?.find(entry => entry.type === type.toLowerCase())?.percent ?? 0) / 100;
        min += (own?.min ?? 0) + Math.round(physical[0]! * moved);
        max += (own?.max ?? 0) + Math.round(physical[1]! * moved);
      }

      return { type, min, max };
    }).filter(entry => entry.max > 0);
    const speed = total(list, /^(\d+)% increased Attack Speed$/u) - total(list, /^(\d+)% reduced Attack Speed$/u);
    const aps = Math.round(1000 / base.time * (1 + speed / 100) * 100) / 100;
    const crit = (base.crit ?? 0) / 100 + total(list, /^\+(\d+(?:\.\d+)?)% to Critical Hit Chance$/u);
    const average = (entry: Damage | undefined) => entry ? (entry.min + entry.max) / 2 : 0;

    return { kind: 'weapon', damage, aps, crit, dps: damage.reduce((sum, entry) => sum + average(entry), 0) * aps, physical: average(damage.find(entry => entry.type === 'Physical')) * aps };
  }

  // «30% increased Armour and Evasion» raises both; the flat line names one of them.
  const defence = (own = 0, name: string, plus: RegExp) => {
    if (own === 0)
      return 0;

    const increased = list.reduce((sum, line) => {
      const found = /^(\d+)% increased (Armour(?:, Evasion)?(?: and (?:Evasion|Energy Shield))?|Evasion(?: Rating)?(?: and Energy Shield)?|Energy Shield)$/u.exec(line);

      return found?.[2]!.includes(name) ? sum + Number(found[1]) : sum;
    }, 0);

    return Math.round((own + total(list, plus)) * (1 + increased / 100) * quality);
  };

  return {
    kind: 'armour',
    armour: defence(base.armour, 'Armour', /^\+(\d+) to Armour$/u),
    evasion: defence(base.evasion, 'Evasion', /^\+(\d+) to Evasion Rating$/u),
    shield: defence(base.shield, 'Energy Shield', /^\+(\d+) to maximum Energy Shield$/u),
  };
}
