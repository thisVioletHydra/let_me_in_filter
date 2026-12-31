// Dedicated visual vocabulary: Atlas nodes, game UI and encounter objects.
// Item names still live in ItemText so price previews and catalog navigation work.
import atlasNodes from './data/atlas-nodes.json';
import atlasSwitches from './data/atlas-switches.json';
import atlasMasters from './data/atlas-masters.json';
import data from './data/mechanic-visuals.json';

export type Term = { asset: string, kind: string, ru?: string, stats?: string[], variants?: { en: string, ru: string }[] };
export type VisualCard = { title: string, asset: string, ru: string, en: string, extraAssets?: string[] };

const terms: Record<string, Term> = {};

for (const [name, node] of Object.entries(atlasNodes))
  terms[name] = { kind: 'node', asset: 'farm-guides/nodes/' + node.icon + '.webp', ru: node.ru, stats: node.stats };

for (const node of atlasSwitches)
  terms[node.name] = { ...terms[node.name], kind: 'node', asset: 'farm-guides/nodes/' + node.icon + '.webp', ru: node.ru, variants: node.variants };

for (const [name, node] of Object.entries(atlasMasters))
  terms[name] = { kind: 'node', asset: 'farm-guides/masters/' + node.icon + '.webp', ru: node.ru, stats: node.stats };

for (const [name, term] of Object.entries(data.terms))
  terms[name] = { ...terms[name], ...term };

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const names = Object.keys(terms).sort((a, b) => b.length - a.length).map(escape).join('|');
const matcher = new RegExp(String.raw`(?<![\p{L}\p{N}_])(${names})(?![\p{L}\p{N}_])`, 'gu');

export function splitTerms(text: string): { text: string, term?: Term }[] {
  return text.split(matcher).map((piece, index) => index % 2 ? { text: piece, term: terms[piece] } : { text: piece }).filter(part => part.text);
}

export function asset(path: string): string {
  return (import.meta.env?.BASE_URL ?? '/') + path;
}

export const stepAssets: Record<string, string[]> = data.steps;
export const legends: Record<string, { title: string, en: string, cards: VisualCard[] }> = data.legends;
export const mirrorAssets: Record<string, string> = data.mirrors;
