<template>
  <span class="fracture-strike" data-fracture-strike data-fracture-bolt aria-hidden="true">
    <svg viewBox="0 0 320 36" preserveAspectRatio="none" fill="none" focusable="false">
      <defs>
        <filter :id="filterId" filterUnits="userSpaceOnUse" x="-34" y="-18" width="390" height="72" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".075 .19" :numOctaves="3" seed="8" result="electricNoise" />
          <feOffset in="electricNoise" dx="-12" dy="-6" result="movingNoise">
            <animate attributeName="dx" from="-12" to="12" dur=".64s" fill="freeze" />
            <animate attributeName="dy" from="-6" to="6" dur=".64s" fill="freeze" />
          </feOffset>
          <feDisplacementMap in="SourceGraphic" in2="movingNoise" scale="12" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient :id="pulseId" gradientUnits="userSpaceOnUse" x1="-100" x2="-12" y1="0" y2="0">
          <stop stop-color="#ff9c39" stop-opacity="0" />
          <stop offset=".28" stop-color="#fff0b1" stop-opacity=".55" />
          <stop offset=".52" stop-color="#fffbe9" />
          <stop offset=".77" stop-color="#ffbe6e" stop-opacity=".7" />
          <stop offset="1" stop-color="#ff9c39" stop-opacity="0" />
          <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="430 0" dur=".32s" repeatCount="2" />
        </linearGradient>
        <path :id="pathId" :d="frames[0]">
          <animate attributeName="d" :values="frames.join(';')" dur=".22s" repeatCount="3" />
        </path>
      </defs>
      <g :filter="'url(#' + filterId + ')'">
        <use class="bolt-halo" :href="'#' + pathId" />
        <use class="bolt-glow" :href="'#' + pathId" />
        <use class="bolt-core" :href="'#' + pathId" />
        <use class="bolt-pulse" :stroke="'url(#' + pulseId + ')'" :href="'#' + pathId" />
      </g>
    </svg>
    <i class="fracture-trail" />
  </span>
</template>

<script setup lang="ts">
import { useId } from 'vue';

const pathId = useId();
const filterId = useId();
const pulseId = useId();
// Electric Border by BalintFerenczy (MIT public CodePen):
// https://codepen.io/BalintFerenczy/pen/KwdoyEN
// Adapted the animated noise/displacement technique to this small, one-shot
// horizontal SVG. Our path, filter parameters and timing are written for this row.
// A liquid electric filament, based on the idea of a turbulent electric border,
// not a static sawtooth. Every frame shares the same vertices; ripples travel
// at different frequencies and rates across the line and change its silhouette.
const points = Array.from({ length: 65 }, (_, index) => -12 + index * 5.5);
const frames = Array.from({ length: 9 }, (_, index) => {
  const phase = index / 8 * Math.PI * 2;

  return points.map((x, at) => {
    const broad = 4.4 * Math.sin(at * .17 + phase) + 2.6 * Math.cos(at * .31 - phase * 2);
    const ripple = 2.9 * Math.sin(at * 1.9 - phase * 3) + 1.8 * Math.cos(at * 2.81 + phase * 2);

    return `${at ? 'L' : 'M'}${x} ${(18 + broad + ripple).toFixed(2)}`;
  }).join(' ');
});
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
.bolt-halo { stroke: #f67413; stroke-width: 17; opacity: .78; filter: blur(5px); }
.bolt-glow { stroke: #ffa536; stroke-width: 7.2; opacity: .96; filter: blur(2.4px); }
.bolt-core { stroke: #fff1c5; stroke-width: 2.7; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 2px #ffd17c); }
.bolt-pulse { stroke-width: 4.1; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 4px #ffdc8a); }
.fracture-trail { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%,  #f3a04c25, transparent 70%); }
@keyframes fracture-strike {
  0% { opacity: 0; clip-path: inset(0 100% 0 0); }
  8% { opacity: .95; }
  18% { clip-path: inset(0 0 0 0); opacity: 1; }
  28% { opacity: .73; }
  41% { opacity: 1; }
  59% { opacity: .75; }
  68% { opacity: .95; }
  83% { opacity: .43; }
  100% { clip-path: inset(0 0 0 0); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .fracture-strike { display: none; animation: none; }
}
</style>
