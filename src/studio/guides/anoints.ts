import data from '../../data/anointments.json' with { type: 'json' };

export type Passive = (typeof data.passives)[number];
export type Amulet = { name: string, ru: string, icon: string, base?: string, mods: string[], modsRu: string[] };
// Slots left to right; -1 is an empty one.
export type Mix = [number, number, number];

export const emotions = data.emotions;
export const passives = data.passives;
export const amulets: Amulet[] = data.amulets;
export const anointIcon = (file: string) => `${import.meta.env?.BASE_URL ?? '/'}anoint-icons/${file}`;

// The order matters: the same three emotions in other slots give another passive.
const recipes = new Map(passives.map((passive) => [passive.mix.join(), passive]));

export function instilled(mix: Mix): Passive | undefined {
  return recipes.get(mix.join());
}

const haystacks = passives.map((passive) => [
  passive.name, passive.ru, ...passive.stats, ...passive.statsRu,
  ...passive.mix.flatMap((index) => [emotions[index].name, emotions[index].ru]),
].join('\n').toLowerCase().replaceAll('ё', 'е'));

// Every word of the query has to be somewhere in the name, the stats or the emotions.
export function findPassives(query: string): Passive[] {
  const words = query.toLowerCase().replaceAll('ё', 'е').split(/\s+/u).filter(Boolean);

  return words.length ? passives.filter((_, index) => words.every((word) => haystacks[index].includes(word))) : passives;
}
