<template>
  <div class="ribbon">
    <ol :class="state" :style="{ '--count': steps.length, '--here': here }">
      <li class="track" aria-hidden="true"><i /></li>
      <li v-for="(entry, index) in steps" :key="index" class="stop" :class="{ done: index < at, now: index === here, failed: lost && index === here, check: entry.need }" :aria-current="index === at ? 'step' : undefined"
        :data-peek="entry.use === 'reveal' ? undefined : entry.use" :title="entry.need ? `Контрольная точка, нужно: ${entry.need.map(need => need.name).join(', ')}` : entry.use === 'reveal' ? 'Открыть скрытое свойство' : undefined">
        <span class="dot" />
        <Eye v-if="entry.use === 'reveal'" :size="14" />
        <img v-else-if="spriteFor(entry.use)" :src="spriteFor(entry.use)" :alt="entry.use"><Gem v-else :size="14" />
      </li>
      <li :key="state" class="marker" aria-hidden="true" />
    </ol>
    <p :key="at" aria-live="polite">
      <b v-if="lost" class="lost-step">Провал на шаге {{ here + 1 }} из {{ steps.length }}.</b>
      <template v-else-if="step">
        <b>{{ at + 1 }}/{{ steps.length }}</b>
        <b class="term name" :data-peek="step.use === 'reveal' ? undefined : step.use">{{ step.use === 'reveal' ? 'Открыть свойство' : step.use }}</b>
        <span v-for="omen in step.omens ?? []" :key="omen" class="term name" :data-peek="omen">+ {{ omen }}</span>
        <b v-if="step.need" class="must">Контрольная точка: {{ step.need.map(need => need.name).join(', ') }}.</b>
        <ItemText :text="step.text" />
      </template>
      <b v-else>Готово. Сравни результат и попробуй ещё раз через корзину.</b>
    </p>
  </div>
</template>

<script setup lang="ts">
// The recipe as a row of icons right under the item: done steps dim, the current one large and named.
import { Eye, Gem } from 'lucide-vue-next';
import { computed } from 'vue';

import type { GoalStep } from '../../studio/crafting-sim/goal.ts';
import ItemText from '../shared/ItemText.vue';

const props = defineProps<{ steps: (GoalStep & { text: string })[], at: number, lost: boolean, spriteFor: (name: string) => string | undefined }>();
const step = computed(() => props.steps[props.at]);
// A lost craft keeps the marker on the step that broke it.
const here = computed(() => Math.max(0, Math.min(props.steps.length - 1, props.lost ? props.at - 1 : props.at)));
const state = computed(() => props.lost ? 'lost' : step.value === undefined ? 'won' : 'going');
</script>

<style scoped>
/* One solid bar that fills up, with a knob crawling along it from stop to stop. Everything is absolute to its
   own row: nothing below moves, and a fast next throw is never held back by the animation. */
ol { --tint: var(--accent); position: relative; display: grid; grid-template-columns: repeat(var(--count), minmax(0, 1fr)); height: 48px; margin: 0; padding: 0; list-style: none; }
ol.lost { --tint: #e05a5a; }
ol.won { --tint: #7ccf7c; }
.track { position: absolute; top: 8px; left: calc(50% / var(--count)); right: calc(50% / var(--count)); height: 8px; border-radius: 999px; background: var(--stroke); }
.track i { display: block; width: calc(var(--here) * 100% / (var(--count) - 1)); height: 100%; border-radius: inherit; background: var(--tint); box-shadow: 0 0 8px var(--tint); transition: width .4s ease, background .2s; }
.stop { grid-row: 1; position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; }
.dot { box-sizing: border-box; width: 12px; height: 12px; margin-top: 6px; border: 2px solid var(--muted); border-radius: 50%; background: var(--well); }
.done .dot { border-color: var(--tint); background: var(--tint); }
.stop img { width: min(22px, 100%); height: 22px; object-fit: contain; opacity: .5; }
.stop svg { opacity: .5; }
.now img, .now svg { opacity: 1; }
.check .dot { border-radius: 2px; border-color: #f08a24; transform: rotate(45deg); }
.done.check .dot { background: #f08a24; }
.marker { position: absolute; top: 2px; left: calc((var(--here) + .5) * 100% / var(--count) - 10px); box-sizing: border-box; width: 20px; height: 20px; border: 3px solid var(--text); border-radius: 50%; background: var(--tint); box-shadow: 0 0 10px 2px var(--tint); pointer-events: none; transition: left .4s cubic-bezier(.3, 1.3, .5, 1), background .2s; }
.lost .marker { animation: broke .6s ease-in-out; }
.won .marker { animation: won .5s ease-out; }
@keyframes broke { 20% { transform: translateX(-5px) scale(1.4); } 40% { transform: translateX(5px) scale(1.5); } 60% { transform: translateX(-4px) scale(1.25); } 80% { transform: translateX(3px); } }
@keyframes won { 50% { transform: scale(1.5); } }
@media (prefers-reduced-motion: reduce) {
  .marker, .track i { transition: none; }
  .lost .marker, .won .marker { animation: none; }
}
.must { color: #f08a24; }
.lost-step { color: #e8956a; }
p { height: 63px; overflow: auto; margin: 4px 0 0; }
p > * { margin-right: 6px; }
.name { color: #f3e3c8; }
.term { text-decoration: underline dashed; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
</style>
