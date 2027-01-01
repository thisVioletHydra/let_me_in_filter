// Current-league acquisition, not a blacklist of effects on existing equipment.
// GGG 1.0.0 (Augment Changes): https://pathofexile2.com/community/post/683/comment/1831
// Vision Runes can no longer be obtained. Legacy of Kingsguard was disabled;
// existing items are unaffected. Keep raw entries for imports, tooltips and stats.
const retired = new Set([
  'Lesser Vision Rune',
  'Vision Rune',
  'Greater Vision Rune',
  'Perfect Vision Rune',
  'Legacy of Kingsguard',
]);

export function isCurrentAugment({ name }: { name: string }): boolean {
  return !retired.has(name);
}
