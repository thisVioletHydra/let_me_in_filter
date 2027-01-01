<template>
  <svg class="shattered-glass" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-glass-shatter>
    <defs>
      <radialGradient :id="glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#effcff" stop-opacity=".98" />
        <stop offset=".2" stop-color="#b6e7f6" stop-opacity=".76" />
        <stop offset=".53" stop-color="#79bddb" stop-opacity=".21" />
        <stop offset="1" stop-color="#75b5ce" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="facet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#d9f5ff" stop-opacity=".22" />
        <stop offset=".28" stop-color="#9ed6ee" stop-opacity=".035" />
        <stop offset=".66" stop-color="#a6e8ff" stop-opacity=".10" />
        <stop offset=".85" stop-color="#effdff" stop-opacity=".34" />
        <stop offset="1" stop-color="#73b8dd" stop-opacity=".02" />
      </linearGradient>
    </defs>
    <!-- A single, off-center impact. Each ray is a crooked brittle fracture, not a soft wave. -->
    <circle class="impact" cx="70" cy="59" r="12" :fill="`url(#${glow})`" />
    <circle class="impact-core" cx="70" cy="59" r=".8" fill="#effcff" />
    <g class="spokes" fill="none">
      <g v-for="(ray, index) in rays" :key="ray" :style="{ '--start': `${(index % 4) * 13}ms` }">
        <path class="crack-dark" :d="ray" pathLength="1" />
        <path class="crack-light" :d="ray" pathLength="1" />
      </g>
    </g>
    <g class="cross-cracks" fill="none">
      <path v-for="(crack, index) in crossCracks" :key="crack" :d="crack" pathLength="1" :style="{ '--start': `${65 + (index % 4) * 18}ms` }" />
    </g>
    <!-- Selected faces catch staggered highlights, then drift away from the impact independently. -->
    <g class="glass-fragments">
      <polygon v-for="part in fragments" :key="part.points" :points="part.points" :fill="`url(#${facet})`" :style="{ '--dx': `${part.dx}px`, '--dy': `${part.dy}px`, '--turn': `${part.turn}deg`, '--start': `${part.delay}ms` }" />
    </g>
    <!-- Small slivers around impact have their own clean specular edges. -->
    <g class="glass-chips" fill="none">
      <path d="M67.7 52.1 70.0 59.0 63.2 56.3 66.6 54.9ZM70.0 59.0 73.9 52.1 75.5 57.6 72.4 59.7ZM70.0 59.0 73.2 62.6 70.0 64.8 67.7 61.9ZM70.0 59.0 64.4 61.9 59.8 59.7 64.4 59.0Z" />
      <path d="M65.5 46.7 64.4 50.8 67.7 49.4M78.7 56.3 76.3 57.6 77.9 59.7M65.5 64.8 63.2 62.6 61.0 64.0M72.4 66.2 71.6 64.0 73.9 64.8" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';

const glow = `${useId()}-impact`;
const facet = `${useId()}-facet`;
// Asymmetric fracture layout, authored in normalized card coordinates. The near,
// middle and far links meet the spokes so the glass actually reads as broken faces.
const rays = [
  'M70.0 59.0 67.7 42.5 63.2 34.3 68.9 17.8 64.4 -2.7',
  'M70.0 59.0 74.7 43.9 79.5 38.4 83.4 23.3 88.9 9.6 91.3 -2.7',
  'M70.0 59.0 79.5 53.5 85.8 42.5 94.5 38.4 102.4 24.7',
  'M70.0 59.0 81.1 61.2 85.0 64.8 93.7 66.9 102.4 64.0',
  'M70.0 59.0 76.3 66.9 87.4 74.1 90.5 82.7 97.6 87.1 102.4 98.6',
  'M70.0 59.0 67.7 68.4 70.8 77.0 66.6 85.6 72.4 102.2',
  'M70.0 59.0 56.5 66.9 53.1 74.1 42.9 80.6 33.9 93.5 16.9 102.2',
  'M70.0 59.0 55.3 59.7 45.2 66.9 29.4 71.2 11.3 77.7 -3.4 83.5',
  'M70.0 59.0 56.5 50.8 45.2 46.7 33.9 35.7 12.4 34.3 -3.4 17.8',
  'M70.0 59.0 64.4 43.9 49.7 30.2 40.6 20.6 29.4 -4.1',
];
const crossCracks = [
  'M64.4 43.9 67.7 42.5 72.4 46.7 74.7 43.9 77.1 50.8 79.5 53.5 78.7 59.0 81.1 61.2',
  'M81.1 61.2 77.9 64.0 76.3 66.9 71.6 66.2 67.7 68.4 64.4 64.8 56.5 66.9',
  'M56.5 66.9 54.2 63.3 55.3 59.7 58.7 56.3 56.5 50.8 61.0 48.0 64.4 43.9',
  'M49.7 30.2 56.5 26.1 63.2 34.3 73.2 30.2 79.5 38.4 82.6 37.0 85.8 42.5',
  'M85.8 42.5 88.9 57.6 85.0 64.8 88.9 69.1 87.4 74.1 81.1 72.7 70.8 77.0',
  'M70.8 77.0 63.2 73.4 53.1 74.1 48.5 71.9 45.2 66.9 39.5 61.9 45.2 46.7 49.7 30.2',
  'M40.6 20.6 55.3 12.3 68.9 17.8 77.1 15.1 83.4 23.3',
  'M94.5 38.4 96.8 52.1 93.7 66.9 96.1 75.5 90.5 82.7 77.9 82.7 66.6 85.6',
  'M66.6 85.6 55.3 82.7 42.9 80.6 37.3 74.8 29.4 71.2 21.5 60.4 33.9 35.7',
  'M12.4 34.3 18.1 52.1 21.5 60.4 9.0 63.3 -3.4 62.6',
  'M33.9 93.5 46.3 95.7 53.1 91.4 66.6 85.6',
  'M97.6 87.1 88.2 92.8 83.4 102.2',
  'M79.5 38.4 76.3 24.7 78.7 9.6',
  'M53.1 74.1 59.8 79.1 56.5 87.8',
  'M45.2 66.9 39.5 69.8 33.9 66.9 26.0 68.4',
];
const fragments = [
  { points: '70.0,59.0 67.7,42.5 72.4,46.7 74.7,43.9 77.1,50.8', dx: 2, dy: -16, turn: -9, delay: 105 },
  { points: '70.0,59.0 77.1,50.8 79.5,53.5 78.7,59.0 81.1,61.2', dx: 15, dy: -4, turn: 10, delay: 125 },
  { points: '70.0,59.0 81.1,61.2 77.9,64.0 76.3,66.9 71.6,66.2', dx: 14, dy: 12, turn: -7, delay: 150 },
  { points: '70.0,59.0 71.6,66.2 67.7,68.4 64.4,64.8 56.5,66.9', dx: -2, dy: 18, turn: 12, delay: 135 },
  { points: '70.0,59.0 56.5,66.9 54.2,63.3 55.3,59.7 58.7,56.3', dx: -19, dy: 5, turn: -10, delay: 150 },
  { points: '70.0,59.0 56.5,50.8 61.0,48.0 64.4,43.9 67.7,42.5', dx: -13, dy: -11, turn: 8, delay: 100 },
  { points: '63.2,34.3 73.2,30.2 79.5,38.4 74.7,43.9 72.4,46.7 67.7,42.5', dx: 6, dy: -15, turn: 6, delay: 200 },
  { points: '79.5,53.5 85.8,42.5 88.9,57.6 85.0,64.8 81.1,61.2', dx: 19, dy: -3, turn: -6, delay: 225 },
  { points: '76.3,66.9 87.4,74.1 81.1,72.7 70.8,77.0 67.7,68.4 71.6,66.2', dx: 10, dy: 17, turn: 7, delay: 210 },
  { points: '56.5,66.9 53.1,74.1 48.5,71.9 45.2,66.9 55.3,59.7 54.2,63.3', dx: -22, dy: 12, turn: 7, delay: 235 },
  { points: '56.5,50.8 45.2,46.7 49.7,30.2 64.4,43.9 61.0,48.0', dx: -16, dy: -15, turn: -5, delay: 215 },
  { points: '87.4,74.1 90.5,82.7 77.9,82.7 66.6,85.6 70.8,77.0 81.1,72.7', dx: 16, dy: 26, turn: 9, delay: 255 },
  { points: '45.2,66.9 39.5,61.9 45.2,46.7 33.9,35.7 21.5,60.4 29.4,71.2', dx: -26, dy: 5, turn: -8, delay: 250 },
];
</script>

<style scoped>
.shattered-glass { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; pointer-events: none; }
.shattered-glass path, .shattered-glass polygon { vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round; }
.impact, .impact-core { transform-box: fill-box; transform-origin: center; animation: impact-ring .36s ease-out both; }
.spokes path, .cross-cracks path { stroke-dasharray: 1; stroke-dashoffset: 1; animation: fracture-grow .94s cubic-bezier(.16,.68,.28,1) var(--start) both; }
.crack-dark { stroke: #071426; stroke-width: 2.6; transform: translate(.28px,.22px); opacity: .8; }
.crack-light { stroke: #dcf3fc; stroke-width: 1.17; filter: drop-shadow(0 0 1px #93c9e39c); }
.cross-cracks path { stroke: #b7d9e9; stroke-width: .77; animation-name: hairline-grow; animation-duration: .83s; }
.glass-fragments polygon { stroke: #b8e9ff9c; stroke-width: .6; transform-box: fill-box; transform-origin: center; animation: glass-displace .78s cubic-bezier(.18,.54,.28,1) var(--start) both; }
.glass-chips { stroke: #e2f8ff; stroke-width: .9; transform-origin: 70% 59%; transform-box: view-box; animation: chip-kick .72s ease-out both; }
@keyframes impact-ring {
  0% { opacity: 0; transform: scale(.16); }
  11% { opacity: .83; }
  100% { opacity: 0; transform: scale(1.35); }
}
@keyframes fracture-grow {
  0% { stroke-dashoffset: 1; opacity: .12; }
  22% { stroke-dashoffset: 0; opacity: 1; }
  68% { stroke-dashoffset: 0; opacity: .90; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes hairline-grow {
  0% { stroke-dashoffset: 1; opacity: 0; }
  30% { stroke-dashoffset: 0; opacity: .85; }
  70% { stroke-dashoffset: 0; opacity: .7; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes glass-displace {
  0% { transform: translate(0,0) rotate(0); opacity: 0; }
  23% { opacity: .82; }
  42% { transform: translate(calc(var(--dx) * .30),calc(var(--dy) * .30)) rotate(calc(var(--turn) * .4)); opacity: .76; }
  100% { transform: translate(var(--dx),var(--dy)) rotate(var(--turn)); opacity: 0; }
}
@keyframes chip-kick { 0% { transform: scale(.2); opacity: 0; } 13% { opacity: .86; } 65% { opacity: .65; } 100% { transform: scale(1.65); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .shattered-glass { display: none; } }
</style>
