// Modifier IDs and complete family sets are cross-checked against the 1.0.1.1
// CoE class matrix and RePoE IDs. An unmatched effect is never guessed.
import type { CraftData } from './data.ts';

import { fits } from './data.ts';

import audit from '../data/craft-families.json' with { type: 'json' };

type Effect = CraftData['essences'][number]['effects'][number];
type Candidate = { id: string, coeId: number, groups: string[], affix: 'p' | 's' };
type Row = { currency: string, on: string, text: string, legacyGroup: string, status: string, classes: Record<string, Candidate[]>, candidates: string[], source: string };
const rows = audit.effects as unknown as Row[];
const textKey = (text: string) => text.replace(/[—–]/gu, '-').split('\n').map(line => line.trim().replace(/\s+/gu, ' ')).sort().join('\n');
const key = (group: string, text: string) => group + '\0' + text;
const groupsByIdentity = new Map<string, Set<string>>();
const familyValues = new Map<string, string[]>();
function remember(group: string, text: string, groups: readonly string[]): void {
  const id = key(group, text);
  const signature = JSON.stringify([...groups].sort());
  const seen = groupsByIdentity.get(id) ?? new Set<string>();
  seen.add(signature);
  groupsByIdentity.set(id, seen);
  if (seen.size === 1)
    familyValues.set(id, [...groups]);
  else
    familyValues.delete(id);
}

for (const entry of audit.natural)
  remember(entry.group, entry.text, entry.groups);

for (const entry of rows)
  for (const choices of Object.values(entry.classes))
    for (const choice of choices) {
      remember(entry.legacyGroup, entry.text, choice.groups);
      remember(choice.groups[0]!, entry.text, choice.groups);
      // Saved items from older builds used the currency itself as the group.
      remember(entry.currency, entry.text, choice.groups);
    }

export const familyAudit = audit;
export const familyAuditRows = (currency: string): readonly Row[] => rows.filter(row => row.currency === currency);
export const verifiedEffect = (currency: string, effect: Effect, cls: string): boolean => rows.some(row => row.currency === currency && row.on === effect.on && row.text === effect.text && Boolean(row.classes[cls]?.length));
export const isAlloy = (currency: string): boolean => currency.endsWith(' Alloy');

export function exactFamilies(mod: { group: string, text: string }): string[] | undefined {
  const known = familyValues.get(key(mod.group, mod.text));
  if (known || !mod.group.endsWith(' Alloy')) return known;

  const historical = rows.find(row => row.currency === mod.group && textKey(row.text) === textKey(mod.text));

  return historical && familyValues.get(key(mod.group, historical.text));
}

export function guaranteedEffect(essence: CraftData['essences'][number], cls: string): Effect | undefined {
  // Alloys use exact currency/class IDs, not the display phrase. This covers
  // Mystic Alloy on Sceptres and refuses unverified classes instead of guessing.
  for (const effect of essence.effects) {
    const checked = rows.find(row => row.currency === essence.name && row.on === effect.on && row.text === effect.text);
    const known = checked?.classes[cls]?.[0];
    if (known && (isAlloy(essence.name) || fits(effect.on, cls)))
      return { ...effect, group: known.groups[0]!, affix: known.affix };
  }

  return isAlloy(essence.name) ? undefined : essence.effects.find(effect => fits(effect.on, cls));
}
