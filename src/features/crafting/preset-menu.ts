// Search recipe purposes and actual supplied data, not just a short title.
import type { Base, Preset } from './sim/index.ts';

import { baseClasses } from './sim/index.ts';

export function presetClass(entry: Preset, bases: Base[]): string {
  return bases.find(base => base.name === entry.base)?.cls ?? '';
}

export function presetGroups(presets: Preset[], bases: Base[]): { cls: string, name: string, list: Preset[] }[] {
  return [...Map.groupBy(presets, entry => presetClass(entry, bases))].map(([cls, list]) => ({ cls, name: baseClasses[cls] ?? cls, list }));
}

const fold = (text: string) => text.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}+%]+/gu, ' ').trim();

export function findPresets(presets: Preset[], bases: Base[], query: string, localize: (text: string) => string = text => text): Preset[] {
  const words = fold(query).split(/\s+/u).filter(Boolean);

  return presets.filter(entry => {
    const cls = presetClass(entry, bases);
    const goals = (entry as Preset & { goal?: { name: string, mod: string }[] }).goal ?? [];
    const fields = [entry.title, entry.base, bases.find(base => base.name === entry.base)?.ru ?? '', cls, baseClasses[cls] ?? '', entry.note ?? '', entry.magicMod ?? '', entry.magicSuffix ?? '', ...goals.flatMap(goal => [goal.name, goal.mod]), ...entry.steps.flatMap(step => [step.text, step.use, ...step.omens ?? [], ...step.need?.flatMap(need => [need.name, need.mod]) ?? []])];
    const hay = fields.map(field => fold(field + ' ' + localize(field))).join(' ');

    return words.every(word => hay.includes(word));
  });
}
