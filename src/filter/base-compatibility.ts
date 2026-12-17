// Trade listings can exist even when the game rejects an exact BaseType.
const rejected = new Set(['crimson silver', 'crimson leather']);

// Forgemarks seen before the client's first failing rule in the published snapshot.
// Do not promote new exchange listings to exact filter conditions automatically.
const supportedForgemarks = new Set([
  'Eternal Gold',
  'Sovereign Iron',
  'Undying Hide',
  'Auric Gold',
  'Bloodvial of Komaki',
  'Sanguine Iron',
  'Bloodvial of Eldra',
  'Bloodvial of Sevira',
  'Incurable Hide',
  'Bloodvial of Rithva',
  'Raw Bloodstone',
]);

export function acceptsExactBase(name: string, category?: string): boolean {
  return !rejected.has(name.trim().toLowerCase()) && (category !== 'Forgemarks' || supportedForgemarks.has(name));
}
