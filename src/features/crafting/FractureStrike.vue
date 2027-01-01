<template>
  <span class="fracture-strike" data-fracture-strike data-fracture-bolt aria-hidden="true">
    <svg viewBox="0 0 320 36" preserveAspectRatio="none" fill="none" focusable="false">
      <defs>
        <filter :id="filterId" filterUnits="userSpaceOnUse" x="-34" y="-18" width="390" height="72" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".035 .08" :numOctaves="2" seed="8" result="electricNoise" />
          <feOffset in="electricNoise" dx="-20" dy="-3" result="movingNoise">
            <animate attributeName="dx" from="-20" to="20" dur=".96s" fill="freeze" />
            <animate attributeName="dy" from="-3" to="3" dur=".96s" fill="freeze" />
          </feOffset>
          <feDisplacementMap in="SourceGraphic" in2="movingNoise" scale="3.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient :id="pulseId" gradientUnits="userSpaceOnUse" x1="-110" x2="-12" y1="0" y2="0">
          <stop stop-color="#ff9c39" stop-opacity="0" />
          <stop offset=".28" stop-color="#ffc679" stop-opacity=".55" />
          <stop offset=".52" stop-color="#ffe2a6" />
          <stop offset=".77" stop-color="#ffbe6e" stop-opacity=".7" />
          <stop offset="1" stop-color="#ff9c39" stop-opacity="0" />
          <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="430 0" dur=".96s" fill="freeze" />
        </linearGradient>
        <path :id="pathId" :d="frames[0]">
          <animate attributeName="d" :values="frames.join(';')" dur=".96s" fill="freeze" />
        </path>
      </defs>
      <g :filter="'url(#' + filterId + ')'">
        <path class="bolt-channel" d="M 5 9 Q 5 31 20 31 H 300 Q 315 31 315 9" />
        <use class="bolt-halo" :href="'#' + pathId" />
        <use class="bolt-glow" :href="'#' + pathId" />
        <use class="bolt-core" :href="'#' + pathId" />
        <use class="bolt-pulse" :stroke="'url(#' + pulseId + ')'" :href="'#' + pathId" />
      </g>
    </svg>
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
// A liquid, rounded lower contour. Each sampled point is also a quadratic
// control point, which creates continuous rounded lips rather than jittery
// zigzags. Slow waves move from left to right without crossing the lettering.
const points = Array.from({ length: 42 }, (_, index) => 20 + index * (280 / 41));
const frames = Array.from({ length: 9 }, (_, index) => {
  const phase = index / 8 * Math.PI * 2;
  const samples = points.map((x, at) => {
    const edge = Math.min(1, at / 3, (points.length - 1 - at) / 3);
    const broad = Math.sin(at * .31 - phase) * .65;
    // Let the larger liquid crests rise in the clear area to the right
    // of the label; a small ripple is enough directly under its text.
    const progress = index / 8;
    const ripples = Math.max(0, Math.sin(at * .76 - phase * 2)) ** 4 * 1.7;
    // Two wider, smooth domes move along the clear right-hand channel.
    const first = 9.5 * Math.exp(-((at - (25.5 + 5 * progress)) ** 2) / 2);
    const second = 8.5 * Math.exp(-((at - (33 + 5 * progress)) ** 2) / 1.7);
    const lip = ripples + first + second;

    return { x, y: 31 + edge * (broad - lip) };
  });
  const curves = samples.slice(0, -1).map((point, at) => {
    const next = samples[at + 1]!;

    return `Q ${point.x.toFixed(2)} ${point.y.toFixed(2)} ${((point.x + next.x) / 2).toFixed(2)} ${((point.y + next.y) / 2).toFixed(2)}`;
  });

  return ['M 5 9 Q 5 31 20 31', ...curves, 'Q 300 31 300 31 Q 315 31 315 9'].join(' ');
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
  animation: fracture-strike .96s ease-out both;
}
.fracture-strike svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.bolt-channel { stroke: #ed903f; stroke-width: 1.2; opacity: .6; stroke-linecap: round; }
.bolt-halo { stroke: #e87d22; stroke-width: 10.5; opacity: .39; filter: blur(4.2px); }
.bolt-glow { stroke: #f19b42; stroke-width: 3.9; opacity: .66; filter: blur(1.8px); }
.bolt-core { stroke: #ffc982; stroke-width: 1.55; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 2px #ffaf55); }
.bolt-pulse { stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 3px #ffb663); }
@keyframes fracture-strike {
  0% { opacity: 0; }
  14% { opacity: .93; }
  34% { opacity: 1; }
  59% { opacity: .94; }
  78% { opacity: .78; }
  100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .fracture-strike { display: none; animation: none; }
}
</style>
