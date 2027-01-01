<template>
  <div class="craft-burst" :data-craft-burst="state" aria-hidden="true">
    <i class="mirror-painted" />
    <i class="mirror-wave" />
    <svg v-if="state === 'corrupted'" class="blood-front" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
      <path class="blood-shadow" d="M103 -5 C98 1 94 5 91 10 S85 13 87 17 Q87 20 78 22 C72 24 73 29 67 33 S62 36 63 39 Q66 42 55 46 C48 48 51 52 44 56 S37 58 39 62 Q40 65 32 69 C27 72 29 76 22 79 S12 82 13 86 Q13 90 5 93 L-4 105" />
      <path class="blood-rim" d="M103 -5 C98 1 94 5 91 10 S85 13 87 17 Q87 20 78 22 C72 24 73 29 67 33 S62 36 63 39 Q66 42 55 46 C48 48 51 52 44 56 S37 58 39 62 Q40 65 32 69 C27 72 29 76 22 79 S12 82 13 86 Q13 90 5 93 L-4 105" />
      <path class="blood-veins" d="M78 22q-5-9-14-5t-12-1m15 17q-12-4-19 3t-9 1M44 56q-8-10-16-4t-12-3m16 20q-7-7-13-4t-13-1m49-18q8 8 15 5l7 7" />
    </svg>
    <svg v-else-if="state === 'mirrored'" class="glass-facets" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
      <path class="glass-facet" d="M100 0 63 31 55 39 78 27 49 55 100 12Z" />
      <path class="glass-facet secondary" d="M39 44 0 90 0 100 26 71 45 51 59 37Z" />
      <path class="glass-edge" d="M99 1 55 39 49 55m-10-11L0 90m100-71L69 43 58 49" />
    </svg>
    <i v-else class="mirror-glint"><i /></i>
  </div>
</template>

<script setup lang="ts">
import type { FrameState } from './item-frame.ts';

defineProps<{ state: FrameState }>();
</script>

<style scoped>
/* State-specific accents travel behind the readable item text; lasting state is
   independent of the transient effect and is drawn by ItemStateFrame. */
.craft-burst {
  --edge: #ed6e78;
  --shine: #ffe2dd;
  --trail: #ac2437;
  --burst-duration: 1.06s;
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  contain: paint;
}
.craft-burst[data-craft-burst="sanctified"] { --edge: #f2bc62; --shine: #fff0be; --trail: #c99533; --burst-duration: .84s; }
.craft-burst[data-craft-burst="mirrored"] { --edge: #9adff6; --shine: #e8faff; --trail: #548ba9; }
.craft-burst[data-craft-burst="destroyed"] { --edge: #b0a0a5; --shine: #e6d9dc; --trail: #69505d; }

.mirror-painted {
  position: absolute;
  inset: 0;
  border: 2px solid var(--edge);
  border-radius: inherit;
  box-shadow: inset 0 0 0 3px #090d18, inset 0 0 0 4px color-mix(in srgb, var(--edge) 70%, transparent), inset 0 0 28px color-mix(in srgb, var(--edge) 14%, transparent);
  background: radial-gradient(ellipse 75% 64% at 50% 54%, color-mix(in srgb, var(--edge) 13%, transparent), transparent 66%);
  animation: paint-state var(--burst-duration) cubic-bezier(.25,.11,.25,1) both;
}
.mirror-wave {
  position: absolute;
  left: -5%; top: -5%; width: 110%; height: 110%;
  background-image: linear-gradient(135deg,
    transparent 36%,
    color-mix(in srgb, var(--trail) 10%, transparent) 40%,
    color-mix(in srgb, var(--edge) 33%, transparent) 47%,
    color-mix(in srgb, var(--shine) 54%, transparent) 49.2%,
    color-mix(in srgb, var(--edge) 20%, transparent) 50.8%,
    transparent 54%,
    color-mix(in srgb, var(--edge) 13%, transparent) 55%,
    transparent 58%);
  background-repeat: no-repeat;
  animation: mirror-sweep var(--burst-duration) cubic-bezier(.25,.11,.25,1) both;
}
.mirror-glint {
  position: absolute;
  left: 4%;
  top: 5%;
  width: clamp(30px, 10vw, 72px);
  aspect-ratio: 1;
  background: radial-gradient(circle, color-mix(in srgb, var(--shine) 45%, transparent), color-mix(in srgb, var(--edge) 30%, transparent) 13%, transparent 58%);
  animation: mirror-travel var(--burst-duration) cubic-bezier(.25,.11,.25,1) both;
}
.mirror-glint > i {
  position: absolute;
  inset: 4%;
  background: var(--shine);
  clip-path: polygon(50% 0,53% 44%,76% 24%,56% 47%,100% 50%,56% 53%,76% 76%,53% 56%,50% 100%,47% 56%,24% 76%,44% 53%,0 50%,44% 47%,24% 24%,47% 44%);
  animation: glint-breathe var(--burst-duration) ease-out both;
}
/* Corruption is a dark crimson fracture in the surface, not a holy star in red. */
.craft-burst[data-craft-burst="corrupted"] .mirror-wave {
  background-image: linear-gradient(135deg, transparent 20%, #24070e16 27%, #31071083 39%, #650b23b3 45%, #a92a4166 48%, #e4546860 49.5%, #3007119e 51%, transparent 53%);
  clip-path: polygon(0 0,100% 0,97% 5%,91% 10%,88% 14%,87% 18%,78% 22%,74% 27%,67% 33%,63% 39%,60% 43%,55% 46%,49% 51%,44% 56%,39% 62%,36% 66%,32% 69%,28% 75%,22% 79%,14% 84%,13% 88%,5% 93%,0 100%);
}
.blood-front, .glass-facets {
  position: absolute;
  left: -5%; top: -5%; width: 110%; height: 110%;
  overflow: visible;
  pointer-events: none;
}
.blood-front { animation: mirror-sweep var(--burst-duration) cubic-bezier(.25,.11,.25,1) both; }
.blood-front path, .glass-facets path { vector-effect: non-scaling-stroke; stroke-linecap: round; stroke-linejoin: round; }
.blood-shadow { stroke: #590b22; stroke-width: 8; opacity: .74; filter: blur(3px); }
.blood-rim { stroke: #df596d; stroke-width: 1.4; opacity: .78; }
.blood-veins { stroke: #ba334a; stroke-width: 1; opacity: .67; }
.craft-burst[data-craft-burst="corrupted"] .mirror-painted {
  background: linear-gradient(135deg, #1d081335, transparent 65%), radial-gradient(ellipse 75% 64% at 50% 54%, #94304819, transparent 66%);
  animation-name: paint-blood;
}
/* The mirror gives two cool, offset specular returns and angular glass faces.
   No star: the facets translate together with the wider twin reflection. */
.craft-burst[data-craft-burst="mirrored"] .mirror-wave {
  background-image: linear-gradient(135deg, transparent 31%, #9cd7f51a 36%, #d0f5ff6b 40%, #f2fdffbd 41.1%, #69b1d24d 42%, transparent 43%, transparent 48%, #a8e7ff32 49%, #edfaffcf 50%, #78c2df55 51.2%, transparent 53%, #9de5fc22 56%, transparent 60%);
  animation-name: glass-sweep;
}
.glass-facets { animation: glass-sweep var(--burst-duration) cubic-bezier(.25,.11,.25,1) both; }
.glass-facet { fill: #9ce0ff25; stroke: #c5f0ffaa; stroke-width: .8; }
.glass-facet.secondary { fill: #e4faff38; stroke: #e4faff92; }
.glass-edge { stroke: #eefbff; stroke-width: 1.15; opacity: .9; }
@keyframes glass-sweep {
  0% { transform: translate(-83%,-92%) scale(1.05); opacity: 0; }
  16% { opacity: .75; }
  47% { opacity: .84; }
  82% { opacity: .55; }
  100% { transform: translate(96%,77%) scale(.96); opacity: 0; }
}
@keyframes paint-blood {
  0% { clip-path: polygon(0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0); }
  50% { clip-path: polygon(0 0,100% 0,93% 12%,82% 19%,66% 30%,68% 38%,45% 53%,46% 61%,28% 76%,13% 85%,0 100%); }
  100% { clip-path: polygon(0 0,100% 0,100% 14%,100% 28%,100% 42%,100% 56%,100% 70%,100% 85%,100% 100%,50% 100%,0 100%); }
}
@keyframes mirror-sweep {
  0% { transform: translate(-85%,-85%); opacity: 0; }
  14% { opacity: .8; }
  72% { opacity: .7; }
  100% { transform: translate(85%,85%); opacity: 0; }
}
@keyframes paint-state {
  0% { clip-path: polygon(0 0,0 0,0 0,0 0,0 0); }
  50% { clip-path: polygon(0 0,100% 0,100% 0,0 100%,0 100%); }
  100% { clip-path: polygon(0 0,100% 0,100% 100%,100% 100%,0 100%); }
}
@keyframes mirror-travel {
  0% { left: 4%; top: 5%; opacity: 0; transform: translate(-50%,-50%) scale(.45); }
  12% { opacity: .78; }
  40% { transform: translate(-50%,-50%) scale(.87); }
  80% { opacity: .55; }
  100% { left: 96%; top: 95%; opacity: 0; transform: translate(-50%,-50%) scale(.34); }
}
@keyframes glint-breathe {
  0% { transform: rotate(-10deg) scale(.5); }
  42% { transform: rotate(0deg) scale(.9); }
  100% { transform: rotate(10deg) scale(.45); }
}
@media (prefers-reduced-motion: reduce) {
  .craft-burst { display: none; }
}
</style>
