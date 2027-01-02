import { apply, craftData, parseItem } from './sim/index.ts';

// Each fork executes against its parent snapshot, never against the result of its sibling.
// Fixed draws illustrate a possible path, not the chance of hitting it.
const path = [
  { id: 'fracture', from: '', currency: 'Fracturing Orb', expected: true },
  { id: 'repeat', from: 'fracture', currency: 'Fracturing Orb', expected: false },
  { id: 'remove-curse', from: 'fracture', currency: 'Orb of Annulment', omen: 'Omen of Light', expected: true },
  { id: 'high-bone', from: 'remove-curse', currency: 'Ancient Rib', omen: 'Omen of Abyssal Echoes', expected: false },
  { id: 'early-mark', from: 'remove-curse', currency: 'Essence of the Abyss', expected: false },
  { id: 'remove-alloy', from: 'remove-curse', currency: 'Orb of Annulment', omen: 'Omen of Dextral Annulment', draw: .99, expected: true },
  { id: 'mark', from: 'remove-alloy', currency: 'Essence of the Abyss', expected: true },
  { id: 'rib', from: 'mark', currency: 'Preserved Rib', omen: 'Omen of Abyssal Echoes', draw: .5, expected: true },
  { id: 'chaos', from: 'rib', currency: 'Chaos Orb', omen: 'Omen of Whittling', expected: false },
] satisfies { id: string, from: string, currency: string, omen?: string, draw?: number, expected: boolean }[];

export function traceFocus(source: string) {
  const parsed = parseItem(craftData, source);
  if (typeof parsed === 'string')
    return { error: parsed };

  if (parsed.unknown.length)
    return { error: parsed.unknown.join('; ') };

  const states = new Map([['', parsed.item]]);
  const rows = path.map(spec => {
    const before = states.get(spec.from);
    const attempt = before && apply(craftData, before, spec.currency, spec.omen ? [spec.omen] : [], () => spec.draw ?? .55);
    if (attempt?.ok)
      states.set(spec.id, attempt.item);

    return { ...spec, before, attempt, matches: attempt?.ok === spec.expected };
  });

  return { item: parsed.item, rows };
}
