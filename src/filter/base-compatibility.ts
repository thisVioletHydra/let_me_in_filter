// Trade names that the game client rejects in exact BaseType conditions.
const rejected = new Set(['crimson silver']);

export function acceptsExactBase(name: string): boolean {
  return !rejected.has(name.trim().toLowerCase());
}
