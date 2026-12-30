import { quiet, slowNetwork } from '../../shared/quiet.ts';

// Load the heavier catalog sections once the page is ready and nothing else is loading,
// one at a time, so the first click shows the section instead of a loading placeholder.
const sections = [
  () => import('../sockets/ExtraSockets.vue'),
  () => import('../anoints/Anoints.vue'),
  () => import('../gems/SkillGems.vue'),
  () => import('../uniques/UniqueCatalog.vue'),
  () => import('../chance/ChanceCatalog.vue'),
  () => import('../map-tiers/AreaProgression.vue'),
  () => import('../farm/FarmGuides.vue'),
  () => import('../rings/KulemakRing.vue'),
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
