<template>
  <figure class="chart">
    <figcaption>
      <h2>{{ title }}</h2>
      <span v-for="line in series" v-show="line.name" :key="line.name" class="key"><i :class="line.tone" />{{ line.name }}</span>
    </figcaption>
    <p class="readout" aria-live="polite">{{ readout }}</p>
    <svg :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="title" @pointerleave="active = undefined">
      <g class="grid">
        <template v-for="tick in ticks" :key="tick.value">
          <line :x1="left" :x2="width - 8" :y1="tick.y" :y2="tick.y" />
          <text :x="left - 6" :y="tick.y + 4" text-anchor="end">{{ tick.value.toLocaleString('ru') }}</text>
        </template>
      </g>
      <g v-for="(line, index) in series" :key="line.name" :class="line.tone">
        <template v-if="bars">
          <rect v-for="(value, at) in line.values" :key="at" :x="x(at) - barWidth / 2" :y="y(value)" :width="barWidth" :height="Math.max(1, height - bottom - y(value))" rx="3" />
        </template>
        <template v-else>
          <polyline :points="line.values.flatMap((value, at) => Number.isFinite(value) ? [`${x(at)},${y(value)}`] : []).join(' ')" />
          <template v-if="labels.length <= 20">
            <circle v-for="(value, at) in line.values" v-show="Number.isFinite(value)" :key="at" :cx="x(at)" :cy="y(value)" :r="active === at && index === series.length - 1 ? 6 : 4" />
          </template>
        </template>
      </g>
      <line v-if="active !== undefined && !bars" class="cursor" :x1="x(active)" :x2="x(active)" y1="8" :y2="height - bottom" />
      <template v-for="(label, at) in labels" :key="label">
        <text v-if="at % labelStep === 0" class="axis" :x="x(at)" :y="height - 6" text-anchor="middle">{{ label }}</text>
        <rect class="hit" :x="x(at) - step / 2" y="0" :width="step" :height="height" :tabindex="labels.length <= 20 ? 0 : -1" :aria-label="tip(at)" @pointerenter="active = at" @focus="active = at" @click="active = at" />
      </template>
    </svg>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const { series, labels, tip, bars = false, height = 240, width = 720 } = defineProps<{
  title: string,
  labels: string[],
  series: { name?: string, tone: 'base' | 'chosen', values: number[] }[],
  tip: (at: number) => string,
  bars?: boolean,
  height?: number,
  // The drawing is scaled to the column: a narrow column passes its own width to keep the numbers readable.
  width?: number,
}>();
const left = 46;
const bottom = 24;
const active = ref<number>();
// The top of the scale is a round number at or above the largest finite value.
const max = computed(() => {
  // A chart of zeros still needs a scale.
  const top = Math.max(0, ...series.flatMap(line => line.values).filter(Number.isFinite)) || 1;
  const unit = 10 ** Math.floor(Math.log10(top));

  return [1, 2, 4, 5, 8, 10].map(times => times * unit).find(value => value >= top) ?? 10 * unit;
});
const step = computed(() => (width - left - 8) / labels.length);
const barWidth = computed(() => Math.max(2, step.value * (labels.length > 20 ? .7 : .55)));
const labelStep = computed(() => Math.ceil(labels.length / Math.min(12, width / 40)));
const x = (at: number) => left + step.value * (at + .5);
const y = (value: number) => height - bottom - Math.min(value, max.value) / max.value * (height - bottom - 16);
const ticks = computed(() => [0, .25, .5, .75, 1].map(part => ({ value: max.value * part, y: y(max.value * part) })));
const readout = computed(() => tip(Math.min(active.value ?? labels.length - 1, labels.length - 1)));
</script>

<style scoped>
.chart { min-width: 0; margin: 0; padding: 18px 20px; border: 1px solid var(--stroke); border-radius: 20px; background: var(--card); }
figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
h2 { margin: 0 auto 0 0; font-size: 16px; }
.key { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 12px; }
.key i { width: 14px; height: 3px; border-radius: 3px; background: var(--muted); }
.key i.chosen { background: var(--accent); }
.readout { min-height: 20px; margin: 6px 0; font-size: 13px; font-variant-numeric: tabular-nums; }
svg { display: block; width: 100%; height: auto; }
text { fill: var(--muted); font-size: 12px; }
.grid line, .cursor { stroke: var(--stroke); }
.cursor { stroke: var(--muted); stroke-dasharray: 3 3; }
polyline { fill: none; stroke-width: 2; }
.base polyline { stroke: var(--muted); }
.base :is(circle, rect) { fill: var(--muted); }
.chosen polyline { stroke: var(--accent); }
.chosen :is(circle, rect) { fill: var(--accent); }
circle { stroke: var(--card); stroke-width: 2; }
.hit { fill: transparent; }
@media (max-width: 560px) { .chart { padding: 14px 10px; } text { font-size: 22px; } }
</style>
