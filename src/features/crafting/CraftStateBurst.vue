<template>
  <div class="craft-burst" :data-craft-burst="state" aria-hidden="true">
    <template v-if="state === 'corrupted'">
      <i class="blood-field" />
      <svg class="blood-network" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        <g class="blood-root">
          <path pathLength="1" d="M1 2 C8 8 12 4 17 9 Q22 12 29 8 T42 11 Q47 12 53 6 M1 2 C5 13 2 17 6 25 S5 39 11 44 Q16 48 13 61 T22 74" />
          <path pathLength="1" d="M17 9 C15 17 30 18 29 25 Q28 30 39 34 T46 41 M6 25 Q17 25 20 36 T34 43" />
          <path pathLength="1" d="M29 25 Q37 20 40 24 T51 22 M20 36 Q23 42 19 48 T27 57 M11 44 Q7 52 9 60" />
        </g>
        <g class="blood-root late">
          <path pathLength="1" d="M99 98 Q88 94 79 96 T61 90 C54 85 52 91 44 83 Q42 80 34 82 M99 98 Q91 87 95 80 T88 66 C80 59 93 54 87 45 Q85 40 90 30" />
          <path pathLength="1" d="M79 96 Q80 86 69 78 T65 70 Q67 63 57 60 M88 66 C78 65 79 56 68 52 L60 52" />
          <path pathLength="1" d="M69 78 Q61 80 57 75 T50 74 M68 52 Q69 45 64 40 M87 45 Q80 41 81 33" />
        </g>
        <g class="blood-crackle" pathLength="1">
          <path d="M38 34 42 32 46 36 49 35 M46 41 49 46 47 50 52 54 M61 66 57 68 54 64 50 65 M54 59 51 54 53 50 48 46" />
        </g>
      </svg>
    </template>
    <MirrorShatter v-else-if="state === 'mirrored'" />
    <template v-else>
      <i class="mirror-painted" />
      <i class="mirror-wave" />
      <i class="mirror-glint"><i /></i>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { FrameState } from './item-frame.ts';

import MirrorShatter from './MirrorShatter.vue';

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
/* Corruption grows from the frame into the card like a spreading stain. The
   branching fissures remain anchored while their tips advance. No travelling ray. */
.blood-field, .blood-network {
  position: absolute; inset: 0; width: 100%; height: 100%; border-radius: inherit; pointer-events: none;
}
.blood-field {
  box-shadow: inset 0 0 22px #7e173638, inset 0 0 0 2px #b4375266;
  animation: blood-infect var(--burst-duration) ease-out both;
}
.blood-field::before, .blood-field::after { content: ''; position: absolute; inset: 0; animation: blood-spread 1.06s cubic-bezier(.18,.62,.24,1) both; }
.blood-field::before { transform-origin: 0 0; background: radial-gradient(ellipse at 4% 3%, #a5223d66, #4e10285c 20%, transparent 66%); }
.blood-field::after { transform-origin: 100% 100%; background: radial-gradient(ellipse at 98% 97%, #911f3950, #4e102844 21%, transparent 62%); animation-delay: .12s; animation-duration: .94s; }
.blood-network path { vector-effect: non-scaling-stroke; stroke-linecap: round; stroke-linejoin: round; }
.blood-root { filter: drop-shadow(0 0 3px #dd254b94) drop-shadow(0 0 9px #690a275c); }
.blood-root path { stroke: #ed5974; stroke-width: 1.65; stroke-dasharray: 1; stroke-dashoffset: 1; animation: vein-grow .96s cubic-bezier(.18,.62,.24,1) both; }
.blood-root path:nth-child(2) { stroke: #ba2e4b; stroke-width: 1.2; animation-delay: .10s; animation-duration: .86s; }
.blood-root path:nth-child(3) { stroke: #7b1b39; stroke-width: .85; animation-delay: .19s; animation-duration: .78s; }
.blood-root.late path { animation-delay: .12s; animation-duration: .89s; }
.blood-root.late path:nth-child(2) { animation-delay: .20s; animation-duration: .80s; }
.blood-root.late path:nth-child(3) { animation-delay: .26s; animation-duration: .76s; }
.blood-crackle { stroke: #cb4966; stroke-width: 1; opacity: 0; animation: blood-join var(--burst-duration) ease-out both; }
@keyframes vein-grow {
  0% { stroke-dashoffset: 1; opacity: 0; }
  13% { opacity: .82; }
  64% { stroke-dashoffset: 0; opacity: .86; }
  100% { stroke-dashoffset: 0; opacity: .14; }
}
@keyframes blood-infect {
  0% { opacity: 0; transform: scale(.98); }
  24% { opacity: .8; }
  65% { opacity: .9; }
  100% { opacity: .42; transform: scale(1); }
}
@keyframes blood-spread {
  0% { opacity: 0; transform: scale(.15); }
  22% { opacity: .8; }
  68% { opacity: .9; transform: scale(1); }
  100% { opacity: .46; transform: scale(1.08); }
}
@keyframes blood-join { 0%,28% { opacity: 0; } 56% { opacity: .7; } 100% { opacity: 0; } }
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
