// What a base comes with before any currency: sockets up to the usual maximum of its kind, and,
// when asked for, the extra socket of an exceptional base and full quality.
import { armours, casterWeapons, martial } from './data.ts';
import { maxQuality } from './item.ts';
import type { Item } from './item.ts';

export type Gear = { exceptional: boolean, quality: boolean };

const big = ['Body Armour', 'Bow', 'Crossbow', 'Staff', 'Warstaff', 'Talisman', 'Two Hand Mace', 'Two Hand Sword', 'Two Hand Axe'];
const socketed = [...martial, ...armours, ...casterWeapons];
const qualityClasses = socketed;

export function socketLimit(cls: string): number {
  if (!socketed.includes(cls))
    return 0;

  return big.includes(cls) ? 2 : 1;
}

export const hasSockets = (cls: string) => socketLimit(cls) > 0;
export const hasPlainQuality = (cls: string) => qualityClasses.includes(cls);

export function outfit(item: Item, gear: Gear): Item {
  const cls = item.base.cls;
  const limit = socketLimit(cls);
  const sockets = [...item.sockets];
  const wanted = limit && gear.exceptional ? limit + 1 : limit;
  while (sockets.length < wanted)
    sockets.push(null);

  // Without the exceptional mark the empty extra socket goes, a filled one stays.
  while (!gear.exceptional && sockets.length > limit && sockets.at(-1) === null)
    sockets.pop();

  let quality = item.quality;
  if (hasPlainQuality(cls) && gear.quality)
    quality = Math.max(quality, 20);
  else if (hasPlainQuality(cls) && quality === 20)
    quality = 0;

  return { ...item, sockets, quality };
}

// A preset step the item does not need any more: its sockets or its quality are already there.
export function ready(item: Item, step: { use: string, until?: string }): boolean {
  if (step.use === 'Artificer\'s Orb')
    return item.sockets.length >= socketLimit(item.base.cls);

  return step.until === 'quality' && item.quality >= maxQuality(item);
}
