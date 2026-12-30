import { quiet, slowNetwork } from '#shared/quiet.ts';

// Load the heavier catalog sections once the page is ready and nothing else is loading,
// one at a time, so the first click shows the section instead of a loading placeholder.
const sections = [
  () => import('#features/sockets/ExtraSockets.vue'),
  () => import('#features/anoints/Anoints.vue'),
  () => import('#features/gems/SkillGems.vue'),
  () => import('#features/uniques/UniqueCatalog.vue'),
  () => import('#features/chance/ChanceCatalog.vue'),
  () => import('#features/map-tiers/AreaProgression.vue'),
  () => import('#features/farm/FarmGuides.vue'),
  () => import('#features/rings/KulemakRing.vue'),
];

export async function prefetchSections(): Promise<void> {
  if (slowNetwork())
    return;

  for (const load of sections) {
    await quiet(500);
    // Without a network the section is fetched when it is opened.
    await load().catch(() => undefined);
  }
}
