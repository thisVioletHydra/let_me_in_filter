<template>
  <div class="craft-burst" :data-craft-burst="state" aria-hidden="true">
    <i class="burst-wave" />
    <i class="burst-aura" />
    <i v-if="state === 'sanctified' || state === 'mirrored'" class="burst-rays" />
    <i v-for="cloud in clouds" :key="cloud.id" class="burst-cloud" :style="cloud.style" />
    <i v-for="spark in sparks" :key="spark.id" class="burst-spark" :style="spark.style" />
  </div>
</template>

<script setup lang="ts">
import type { FrameState } from './item-frame.ts';

defineProps<{ state: FrameState }>();

// Fixed particle trajectories avoid random DOM churn; only CSS opacity/transforms animate.
function particles(count: number, offset: number) {
  return Array.from({ length: count }, (_, id) => {
    const angle = offset + Math.PI * 2 * id / count;
    const spread = 0.64 + (id % 4) * 0.14;

    return {
      id,
      style: {
        '--dx': Math.cos(angle).toFixed(3),
        '--dy': (Math.sin(angle) * spread).toFixed(3),
        '--delay': `${(id % 5) * 19}ms`,
        '--spin': `${id * 43}deg`,
        '--size': (0.75 + (id % 4) * 0.12).toFixed(2),
      },
    };
  });
}
const clouds = particles(9, .3);
const sparks = particles(20, .12);
</script>

<style scoped>
.craft-burst {
  --glow: #b92937;
  --edge: #ed6e78;
  --smoke: #17070c;
  --core: #5c091c;
  --reach: clamp(98px, 21vw, 205px);
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  contain: paint;
}
.craft-burst[data-craft-burst="sanctified"] { --glow: #d9a643; --edge: #ffe4a0; --smoke: #61451d; --core: #c29446; }
.craft-burst[data-craft-burst="mirrored"] { --glow: #457a9b; --edge: #cfedff; --smoke: #142c44; --core: #679bc4; }
.craft-burst[data-craft-burst="destroyed"] { --glow: #685358; --edge: #c4adb4; --smoke: #09090e; --core: #56464c; }
.craft-burst > i { position: absolute; display: block; left: 50%; top: 53%; pointer-events: none; }
.burst-wave {
  width: 42%;
  aspect-ratio: 1;
  border: 1px solid var(--edge);
  border-radius: 50%;
  box-shadow: 0 0 17px 4px color-mix(in srgb, var(--glow) 45%, transparent), inset 0 0 12px var(--glow);
  animation: wave-out .72s cubic-bezier(.1,.72,.25,1) both;
}
.burst-aura {
  width: 85%;
  aspect-ratio: 1;
  background: radial-gradient(ellipse, color-mix(in srgb, var(--glow) 60%, transparent), transparent 68%);
  animation: aura-out .92s ease-out both;
}
.burst-cloud {
  width: clamp(74px, 17vw, 136px);
  height: clamp(58px, 13vw, 104px);
  border-radius: 50%;
  filter: blur(6px);
  mask-image: radial-gradient(ellipse, #000 26%, #0009 48%, transparent 75%);
  background:
    radial-gradient(ellipse at 35% 44%, var(--smoke) 0 18%, transparent 65%),
    radial-gradient(ellipse at 66% 33%, var(--core) 0 12%, transparent 61%),
    radial-gradient(ellipse at 48% 67%, var(--smoke) 0 15%, var(--core) 32%, transparent 69%);
  animation: puff-out 1.15s cubic-bezier(.1,.68,.25,1) var(--delay) both;
}
.burst-spark {
  width: 4px;
  height: 10px;
  border-radius: 90%;
  background: var(--edge);
  box-shadow: 0 0 5px var(--glow);
  animation: spark-out .86s cubic-bezier(.16,.67,.26,1) var(--delay) both;
}
.burst-rays {
  width: 112%;
  aspect-ratio: 1;
  background: repeating-conic-gradient(from 5deg, transparent 0deg 15deg, color-mix(in srgb, var(--edge) 30%, transparent) 16deg 18deg, transparent 22deg 38deg);
  mask-image: radial-gradient(ellipse, transparent 6%, #000 32%, transparent 68%);
  animation: ray-out 1.05s ease-out both;
}
[data-craft-burst="mirrored"] .burst-rays {
  background: linear-gradient(121deg, transparent 35%, color-mix(in srgb, var(--edge) 55%, transparent) 42%, transparent 49% 56%, color-mix(in srgb, var(--edge) 34%, transparent) 58%, transparent 62%);
  mask-image: radial-gradient(ellipse, #000, transparent 69%);
  animation: gleam-out .85s ease-out both;
}
[data-craft-burst="mirrored"] .burst-cloud { opacity: .5; }
[data-craft-burst="destroyed"] .burst-spark { width: 4px; height: 5px; border-radius: 1px; background: #a59492; box-shadow: none; }
@keyframes wave-out {
  0% { opacity: 0; transform: translate(-50%,-50%) scale(.25); }
  18% { opacity: .65; }
  100% { opacity: 0; transform: translate(-50%,-50%) scale(2.8); }
}
@keyframes aura-out {
  0% { opacity: 0; transform: translate(-50%,-50%) scale(.35); }
  24% { opacity: .72; }
  100% { opacity: 0; transform: translate(-50%,-50%) scale(1.45); }
}
@keyframes puff-out {
  0% { opacity: 0; transform: translate(-50%,-50%) scale(.2) rotate(var(--spin)); }
  20% { opacity: .83; }
  46% { opacity: .65; }
  100% { opacity: 0; transform: translate(-50%,-50%) translate(calc(var(--dx) * var(--reach)),calc(var(--dy) * var(--reach) - 26px)) scale(calc(var(--size) * 1.65)) rotate(calc(var(--spin) + 45deg)); }
}
@keyframes spark-out {
  0% { opacity: 0; transform: translate(-50%,-50%) rotate(var(--spin)) scale(.3); }
  20% { opacity: .95; }
  75% { opacity: .6; }
  100% { opacity: 0; transform: translate(-50%,-50%) translate(calc(var(--dx) * var(--reach) * 1.25),calc(var(--dy) * var(--reach) * 1.25)) rotate(calc(var(--spin) + 70deg)) scale(.25); }
}
@keyframes ray-out {
  0% { opacity: 0; transform: translate(-50%,-50%) rotate(-10deg) scale(.3); }
  30% { opacity: .8; }
  100% { opacity: 0; transform: translate(-50%,-50%) rotate(12deg) scale(1.3); }
}
@keyframes gleam-out {
  0% { opacity: 0; transform: translate(-86%,-50%); }
  35% { opacity: .8; }
  100% { opacity: 0; transform: translate(-14%,-50%); }
}
@media (prefers-reduced-motion: reduce) {
  .craft-burst { display: none; }
}
</style>
