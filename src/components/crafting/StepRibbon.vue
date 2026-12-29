<template>
  <div class="ribbon">
    <ol :class="state" :style="{ '--count': steps.length, '--here': here }">
      <li v-for="(entry, index) in steps" :key="index" :class="{ done: index < at, failed: lost && index === here, check: entry.need }" :aria-current="index === at ? 'step' : undefined"
        :title="entry.need && `Контрольная точка, нужно: ${entry.need.map(need => need.name).join(', ')}`">
        <span v-if="entry.use === 'reveal'" title="Открыть скрытое свойство"><Eye :size="15" /></span>
        <span v-else :data-peek="entry.use"><img v-if="spriteFor(entry.use)" :src="spriteFor(entry.use)" :alt="entry.use"><Gem v-else :size="15" /></span>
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
/* A track of dots with a marker that crawls to the current one. Everything is absolute to its own row:
   nothing below moves, and a fast next throw is never held back by the animation. */
ol { position: relative; display: grid; grid-template-columns: repeat(var(--count), minmax(0, 1fr)); align-items: center; height: 46px; margin: 0; padding: 0; list-style: none; }
ol::before { content: ''; position: absolute; top: 22px; left: calc(50% / var(--count)); right: calc(50% / var(--count)); height: 2px; background: var(--stroke); }
li:not(.marker) { grid-row: 1; justify-self: center; position: relative; width: min(26px, 100% - 2px); aspect-ratio: 1; border: 1px solid var(--stroke); border-radius: 50%; background: var(--card); }
li span { display: grid; place-items: center; width: 100%; height: 100%; }
img { width: 78%; height: 78%; object-fit: contain; }
li.done { border-color: var(--accent); background: var(--accent-wash); }
li.done span { opacity: .55; }
li.failed { border-color: #e05a5a; background: #e05a5a55; }
li.failed span { opacity: 1; }
li.check::after { content: ''; position: absolute; top: -5px; right: -2px; width: 7px; height: 7px; background: #f08a24; transform: rotate(45deg); }
.marker { position: absolute; top: 5px; left: calc((var(--here) + .5) * 100% / var(--count) - 18px); box-sizing: border-box; width: 36px; height: 36px; border: 3px solid var(--accent); border-radius: 50%; box-shadow: 0 0 8px var(--accent); pointer-events: none; transition: left .35s cubic-bezier(.3, 1.3, .5, 1), border-color .2s; }
.lost .marker { border-color: #e05a5a; box-shadow: 0 0 12px #e05a5a; animation: broke .6s ease-in-out; }
.won .marker { border-color: #7ccf7c; box-shadow: 0 0 12px #7ccf7c; animation: won .5s ease-out; }
@keyframes broke { 20% { transform: translateX(-5px) scale(1.25); } 40% { transform: translateX(5px) scale(1.3); } 60% { transform: translateX(-4px) scale(1.15); } 80% { transform: translateX(3px); } }
@keyframes won { 50% { transform: scale(1.3); } }
@media (prefers-reduced-motion: reduce) {
  .marker { transition: none; }
  .lost .marker, .won .marker { animation: none; }
}
.must { color: #f08a24; }
.lost-step { color: #e8956a; }
p { height: 63px; overflow: auto; margin: 4px 0 0; }
p > * { margin-right: 6px; }
.name { color: #f3e3c8; }
.term { text-decoration: underline dashed; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
</style>
