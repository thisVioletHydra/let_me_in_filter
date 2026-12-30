// Load the heavier catalog sections while the browser is idle,
// so the first click shows the section instead of a loading placeholder.
export function prefetchSections(): void {
  const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 200));
  idle(() => {
    void import('../sockets/ExtraSockets.vue');
    void import('../anoints/Anoints.vue');
    void import('../gems/SkillGems.vue');
    void import('../uniques/UniqueCatalog.vue');
    void import('../chance/ChanceCatalog.vue');
    void import('../map-tiers/AreaProgression.vue');
    void import('../farm/FarmGuides.vue');
    void import('../rings/KulemakRing.vue');
  });
}
