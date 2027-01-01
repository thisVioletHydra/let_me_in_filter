<template>
  <div class="craft-burst" :data-craft-burst="state" aria-hidden="true">
    <i class="mirror-painted" />
    <i class="mirror-wave" />
    <i class="mirror-glint"><i /></i>
  </div>
</template>

<script setup lang="ts">
import type { FrameState } from './item-frame.ts';

defineProps<{ state: FrameState }>();
</script>

<style scoped>
/* A single travelling reflection, like turning a polished item under a ray of
   light. Everything is behind the live text; the item's lasting state is drawn
   independently by ItemStateFrame and the article's data-item-state. */
.craft-burst {
  --edge: #ed6e78;
  --shine: #ffe2dd;
  --trail: #ac2437;
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  contain: paint;
}
.craft-burst[data-craft-burst="sanctified"] { --edge: #f2bc62; --shine: #fff0be; --trail: #c99533; }
.craft-burst[data-craft-burst="mirrored"] { --edge: #9adff6; --shine: #e8faff; --trail: #548ba9; }
.craft-burst[data-craft-burst="destroyed"] { --edge: #b0a0a5; --shine: #e6d9dc; --trail: #69505d; }

.mirror-painted {
  position: absolute;
  inset: 0;
  border: 2px solid var(--edge);
  border-radius: inherit;
  box-shadow: inset 0 0 0 3px #090d18, inset 0 0 0 4px color-mix(in srgb, var(--edge) 70%, transparent), inset 0 0 28px color-mix(in srgb, var(--edge) 14%, transparent);
  background: radial-gradient(ellipse 75% 64% at 50% 54%, color-mix(in srgb, var(--edge) 13%, transparent), transparent 66%);
  animation: paint-state 1.06s cubic-bezier(.25,.11,.25,1) both;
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
  animation: mirror-sweep 1.06s cubic-bezier(.25,.11,.25,1) both;
}
.mirror-glint {
  position: absolute;
  left: 4%;
  top: 5%;
  width: clamp(30px, 10vw, 72px);
  aspect-ratio: 1;
  background: radial-gradient(circle, color-mix(in srgb, var(--shine) 45%, transparent), color-mix(in srgb, var(--edge) 30%, transparent) 13%, transparent 58%);
  animation: mirror-travel 1.06s cubic-bezier(.25,.11,.25,1) both;
}
.mirror-glint > i {
  position: absolute;
  inset: 4%;
  background: var(--shine);
  clip-path: polygon(50% 0,53% 44%,76% 24%,56% 47%,100% 50%,56% 53%,76% 76%,53% 56%,50% 100%,47% 56%,24% 76%,44% 53%,0 50%,44% 47%,24% 24%,47% 44%);
  animation: glint-breathe 1.06s ease-out both;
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
