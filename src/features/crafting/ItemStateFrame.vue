<template>
  <div v-if="state" class="state-seal" :data-seal="state">
    <div class="edge-art" aria-hidden="true">
      <i v-for="position in ['nw','ne','sw','se']" :key="position" class="corner" :class="position"></i>
      <i v-if="state === 'sanctified'" class="rays"></i>
      <i v-if="state === 'mirrored'" class="reflection"></i>
      <i v-if="state === 'sanctified'" class="motes"></i>
    </div>
    <div class="seal-line" aria-hidden="true">
      <i></i>
      <svg v-if="state === 'sanctified'" class="holy-crest" viewBox="0 0 100 44" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <!-- A small original engraving: a hooded pilgrim in front of a winged solar disc. -->
        <g opacity=".72" stroke-width=".85"><path d="M50 1v5m-8-4 2 5m-10-2 4 5M27 9l6 4m30-3 4-5m-11 2 2-5m9 11 6-4"/><circle cx="50" cy="19" r="12"/><circle cx="50" cy="19" r="10" stroke-dasharray="1 2"/></g>
        <path fill="#322b21" d="M43 28C31 26 25 20 18 11l4 12-17-7 11 10-9-2c7 6 17 10 32 11l4-7Zm14 0c12-2 18-8 25-17l-4 12 17-7-11 10 9-2c-7 6-17 10-32 11l-4-7Z"/>
        <path opacity=".7" d="m21 16 9 13-13-6m20 9-12-2m54-14-9 13 13-6m-20 9 12-2"/>
        <path fill="#5c4930" d="M50 7c-4 4-9 10-9 16l2 3-7 10 14 5 14-5-7-10 2-3c0-6-5-12-9-16Z"/>
        <path fill="#101019" d="m50 12-5 10 5 4 5-4-5-10Z"/><path d="m41 34 7-5 2-8 2 8 7 5m-9-7v10"/>
        <path d="M11 31v6m-2-4h4m76-2v6m-2-4h4" opacity=".85"/>
      </svg>
      <svg v-else-if="state === 'corrupted'" viewBox="0 0 48 36" fill="none" stroke="currentColor" stroke-linejoin="round">
        <path fill="#471a23" d="m24 3 5 7-1 8 11-9-5 16-10 9-10-9L9 9l11 9-1-8 5-7Z"/>
        <path d="m24 9 2 7-2 12-2-12 2-7Zm-6 14-4-5m16 5 4-5M5 12l3 12 4 3m31-15-3 12-4 3"/>
      </svg>
      <svg v-else-if="state === 'mirrored'" viewBox="0 0 48 36" fill="none" stroke="currentColor" stroke-linejoin="round">
        <path fill="#173d4e" d="m18 4 10 6v14l-10 7-10-7V10l10-6Z"/><path fill="#1c303e" d="m30 6 10 6v13l-10 7-10-7V12l10-6Z"/>
        <path opacity=".85" d="m30 10 6 4v9l-6 4-6-4v-9l6-4Zm-5 10 8-6m-5 9 6-5M12 16l6-5"/>
      </svg>
      <svg v-else viewBox="0 0 48 36" fill="none" stroke="currentColor" stroke-linejoin="round">
        <path fill="#352c31" d="m15 3 9 4-6 9 5 2-11 11-3-10 6-16Zm14 8 8 1 2 11-13 10 3-12-5-2 5-8Z"/>
        <path d="m9 7 2 4m27-7-4 4M5 24l2 2m29 4 3-2"/>
      </svg>
      <i></i>
    </div>
    <div class="seal-labels"><span v-for="flag in states" :key="flag">{{ labels[flag][english ? 1 : 0] }}</span></div>
  </div>
</template>

<script setup lang="ts">
import type { FrameState } from './item-frame.ts';

import { computed } from 'vue';
import { english } from '#i18n/locale.ts';

const props = defineProps<{ states: FrameState[] }>();
const state = computed(() => props.states[0]);
const labels = {
  sanctified: ['Освящён', 'Sanctified'],
  corrupted: ['Осквернён', 'Corrupted'],
  mirrored: ['Зеркальная копия', 'Mirrored'],
  destroyed: ['Уничтожен', 'Destroyed'],
} as const;
</script>

<style scoped>
.state-seal { color: var(--seal-ink); padding: 0 0 4px; pointer-events: none; }
.seal-line { display: flex; justify-content: center; align-items: center; height: 22px; gap: 3px; }
.seal-line > svg { flex: none; height: 100%; width: 35px; }
.seal-line > svg.holy-crest { width: 75px; height: 32px; }
.seal-line:has(.holy-crest) { height: 32px; }
.seal-line > i { width: clamp(15px, 9%, 50px); height: 3px; background: linear-gradient(90deg, transparent, currentColor); clip-path: polygon(0 50%,100% 0,94% 100%); opacity: .72; }
.seal-line > i:last-child { transform: scaleX(-1); }
.seal-labels { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 5px; margin-top: 1px; font: 650 10px/1.3 system-ui, sans-serif; letter-spacing: .09em; text-transform: uppercase; }
.seal-labels span + span::before { content: '·'; margin-right: 5px; }
.edge-art { position: absolute; z-index: -1; inset: 1px; border-radius: inherit; overflow: hidden; pointer-events: none; background: radial-gradient(ellipse 75% 32% at 50% -10%, color-mix(in srgb, var(--seal-ink) 24%, transparent), transparent); }
.corner { position: absolute; width: 21px; height: 21px; top: 1px; left: 1px; color: var(--seal-ink); border-top: 2px solid; border-left: 2px solid; clip-path: polygon(0 0,100% 0,100% 12%,40% 12%,12% 40%,12% 100%,0 100%); background: currentColor; opacity: .85; }
.corner.ne { left: auto; right: 1px; transform: scaleX(-1); }
.corner.sw { top: auto; bottom: 1px; transform: scaleY(-1); }
.corner.se { top: auto; left: auto; right: 1px; bottom: 1px; transform: scale(-1); }
[data-seal=corrupted] .corner { clip-path: polygon(0 0,100% 0,70% 12%,49% 9%,66% 36%,25% 18%,18% 64%,12% 47%,0 100%); }
[data-seal=destroyed] .corner { clip-path: polygon(0 0,34% 0,27% 12%,44% 20%,10% 42%,0 100%,0 45%,11% 22%); }
[data-seal=mirrored] .corner { clip-path: polygon(0 0,100% 0,50% 20%,15% 57%,0 100%,0 71%,24% 27%); }
.rays,.reflection,.motes { position: absolute; inset: 0; pointer-events: none; }
[data-seal=sanctified] .edge-art { background: radial-gradient(ellipse 63% 20% at 50% -10%, #e5b74f55, transparent), radial-gradient(ellipse 7px 65% at 0 48%, #f6d99551, transparent), radial-gradient(ellipse 7px 65% at 100% 48%, #f6d99551, transparent); }
[data-seal=sanctified] .holy-crest { filter: drop-shadow(0 0 4px #e0b75148); }
.rays { height: 75px; background: repeating-conic-gradient(from 100deg at 50% -30%, transparent 0deg 7deg, #ffdd8a27 8deg 9deg, transparent 10deg 21deg); mask-image: linear-gradient(#000,transparent); }
.motes { background: radial-gradient(circle at 9% 22%, #ffe4a4 0 1px, transparent 2px), radial-gradient(circle at 94% 31%, #ffe4a4 0 1px, transparent 2px), radial-gradient(circle at 4% 67%, #cca04c 0 1px, transparent 1.8px), radial-gradient(circle at 98% 72%, #cca04c 0 1px, transparent 1.8px); opacity: .55; }
.reflection { height: 65px; background: linear-gradient(124deg,transparent 8%,#a5eeff1c 9%,transparent 11% 78%,#a5eeff1c 79%,transparent 82%); mask-image: linear-gradient(#000,transparent); }
@media (prefers-reduced-motion: no-preference) {
  .seal-line { animation: press-seal .42s ease-out both; }
  .motes { animation: votive 4s ease-in-out 2 alternate; }
}
@keyframes press-seal { from { opacity: .25; transform: translateY(-3px); } }
@keyframes votive { to { opacity: .27; transform: translateY(-4px); } }
</style>
