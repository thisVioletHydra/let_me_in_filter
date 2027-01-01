<template>
  <span class="fracture-strike" data-fracture-strike data-fracture-bolt aria-hidden="true">
    <svg viewBox="0 0 320 36" preserveAspectRatio="none" fill="none" focusable="false">
      <path class="bolt-glow" :d="bolt" />
      <path class="bolt-core" :d="bolt" />
      <path class="bolt-branches" d="M57 19 Q65 11 72 5 L87 9 Q96 5 102 0 M113 18 Q125 28 134 32 L143 27 154 36 M171 14 Q185 5 193 7 L207 1 M243 19 Q253 28 266 25 L275 35 286 31" />
    </svg>
    <i class="fracture-trail" />
  </span>
</template>

<script setup lang="ts">
const bolt = 'M-16 23 Q4 21 13 17 L25 22 Q34 25 43 14 L50 11 57 19 Q66 22 76 16 L88 21 98 12 Q107 11 113 18 L123 14 133 24 Q142 28 151 20 L163 22 171 14 Q179 10 190 17 L201 13 210 22 Q220 24 229 16 L236 12 243 19 253 15 Q263 17 271 13 L281 22 291 16 Q306 14 334 19';
</script>

<style scoped>
.fracture-strike {
  position: absolute;
  z-index: 2;
  inset: 0 -5px;
  grid-area: auto !important;
  overflow: hidden;
  pointer-events: none;
  animation: fracture-strike .64s ease-out both;
}
.fracture-strike svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.bolt-glow { stroke: #d3a557; stroke-width: 5; opacity: .6; filter: blur(2px); }
.bolt-core { stroke: #fff9e8; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 3px #e6c077); }
.bolt-branches { stroke: #d3a557; stroke-width: .85; stroke-linecap: round; opacity: .85; }
.fracture-trail { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%, #d3a5571c, transparent 70%); }
@keyframes fracture-strike {
  0% { opacity: 0; clip-path: inset(0 100% 0 0); }
  14% { opacity: .95; }
  26% { clip-path: inset(0 0 0 0); opacity: .92; }
  48% { opacity: .8; }
  100% { clip-path: inset(0 0 0 0); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .fracture-strike { display: none; animation: none; }
}
</style>
