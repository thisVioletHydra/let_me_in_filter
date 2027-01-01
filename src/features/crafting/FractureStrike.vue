<template>
  <span class="fracture-strike" data-fracture-strike data-fracture-bolt aria-hidden="true">
    <svg viewBox="0 0 320 36" preserveAspectRatio="none" fill="none" focusable="false">
      <defs>
        <filter :id="filterId" filterUnits="userSpaceOnUse" x="-34" y="-18" width="390" height="72" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".075 .15" :numOctaves="3" seed="11" result="noise" />
          <feOffset in="noise" dx="-18" dy="-8" result="flowOne">
            <animate attributeName="dx" from="-18" to="22" dur=".9s" fill="freeze" />
            <animate attributeName="dy" from="-8" to="9" dur=".9s" fill="freeze" />
          </feOffset>
          <feOffset in="noise" dx="12" dy="7" result="flowTwo">
            <animate attributeName="dx" from="12" to="-17" dur=".9s" fill="freeze" />
            <animate attributeName="dy" from="7" to="-9" dur=".9s" fill="freeze" />
          </feOffset>
          <feComposite in="flowOne" in2="flowTwo" operator="arithmetic" k2=".5" k3=".5" result="liquidField" />
          <feDisplacementMap in="SourceGraphic" in2="liquidField" scale="8" xChannelSelector="R" yChannelSelector="G">
            <animate attributeName="scale" values="5;12;9;4" dur=".9s" fill="freeze" />
          </feDisplacementMap>
        </filter>
        <linearGradient :id="pulseId" gradientUnits="userSpaceOnUse" x1="-148" x2="25" y1="0" y2="0">
          <stop stop-color="#ec741c" stop-opacity="0" />
          <stop offset=".24" stop-color="#e98129" stop-opacity=".22" />
          <stop offset=".52" stop-color="#ffaf50" stop-opacity=".8" />
          <stop offset=".74" stop-color="#fff2c1" />
          <stop offset=".91" stop-color="#ffbc5e" stop-opacity=".95" />
          <stop offset="1" stop-color="#ff8a24" stop-opacity="0" />
          <animateTransform attributeName="gradientTransform" type="translate" values="0 0;310 0;465 0" keyTimes="0;.53;1" dur=".9s" fill="freeze" />
        </linearGradient>
        <path :id="pathId" :d="frames[0]">
          <animate attributeName="d" :values="frames.join(';')" dur=".9s" fill="freeze" />
        </path>
        <path :id="forkId" :d="forks[0]">
          <animate attributeName="d" :values="forks.join(';')" dur=".9s" fill="freeze" />
        </path>
      </defs>
      <g :filter="'url(#' + filterId + ')'" :stroke="'url(#' + pulseId + ')'">
        <use class="bolt-halo" :href="'#' + pathId" />
        <use class="bolt-glow" :href="'#' + pathId" />
        <use class="fork-glow" :href="'#' + forkId" />
        <use class="bolt-core" :href="'#' + pathId" />
        <use class="fork-core" :href="'#' + forkId" />
      </g>
    </svg>
  </span>
</template>

<script setup lang="ts">
import { useId } from 'vue';

const pathId = useId();
const filterId = useId();
const pulseId = useId();
const forkId = useId();
// Electric Border by BalintFerenczy (MIT public CodePen):
// https://codepen.io/BalintFerenczy/pen/KwdoyEN
// Original short strike adapted to a horizontal row: two moving noise fields
// deform a changing jagged channel and its forks while a light packet runs along it.
const xs = [-14, 1, 17, 29, 37, 58, 66, 78, 104, 113, 118, 136, 151, 173, 180, 197, 215, 226, 232, 253, 262, 279, 301, 308, 320, 336];
const hash = (at: number, frame: number) => {
  const sample = Math.sin(at * 17.43 + frame * 29.71 + 8) * 43758.5453;

  return sample - Math.floor(sample);
};
const shapes = Array.from({ length: 12 }, (_, frame) => xs.map((x, at) => {
  const bend = 4.2 * Math.sin(at * .61 - frame * .67) + 2.3 * Math.sin(at * .27 + frame * .84);
  const detail = (hash(at, frame) - .5) * 10;

  return { x, y: Math.min(29, Math.max(7, 19 + bend + detail)) };
}));
const coordinate = (point: { x: number, y: number }) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
const frames = shapes.map(points => points.map((point, at) => `${at ? 'L' : 'M'}${coordinate(point)}`).join(' '));
const forks = shapes.map((points, frame) => {
  // Asymmetric branches peel off actual moving vertices, then evaporate with
  // the packet instead of appearing as a stationary, repeated decoration.
  return [6, 15, 19].map((at, index) => {
    const start = points[at]!;
    const direction = index === 1 ? -1 : 1;
    const reach = 15 + hash(at + 3, frame) * 19;
    const y = direction > 0 ? 30 : 5;

    return `M${coordinate(start)} L${coordinate({ x: start.x + 5, y: start.y + direction * 4 })} Q${coordinate({ x: start.x + reach * .48, y })} ${coordinate({ x: start.x + reach * .7, y: y - direction * 2 })} L${coordinate({ x: start.x + reach, y })}`;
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
  animation: fracture-strike .9s linear both;
}
.fracture-strike svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.bolt-halo { stroke-width: 9.5; opacity: .55; filter: blur(3.4px); }
.bolt-glow { stroke-width: 4.3; opacity: .9; filter: blur(1.5px); }
.bolt-core { stroke-width: 1.85; stroke-linecap: round; stroke-linejoin: round; }
.fork-glow { stroke-width: 3; opacity: .45; filter: blur(1.6px); }
.fork-core { stroke-width: .95; stroke-linecap: round; stroke-linejoin: round; opacity: .83; }
@keyframes fracture-strike {
  0% { opacity: 0; }
  9% { opacity: 1; }
  30% { opacity: .84; }
  46% { opacity: 1; }
  68% { opacity: .72; }
  100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .fracture-strike { display: none; animation: none; }
}
</style>
