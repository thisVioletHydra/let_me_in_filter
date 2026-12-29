<template>
  <div class="ribbon">
    <ol>
      <li v-for="(entry, index) in steps" :key="index" :class="{ done: index < at, now: index === at }" :aria-current="index === at ? 'step' : undefined">
        <span v-if="entry.use === 'reveal'" title="Открыть скрытое свойство"><Eye :size="18" /></span>
        <span v-else :data-peek="entry.use"><img v-if="spriteFor(entry.use)" :src="spriteFor(entry.use)" :alt="entry.use"><Gem v-else :size="18" /></span>
      </li>
    </ol>
    <p :key="at" aria-live="polite">
      <template v-if="step">
        <b>{{ at + 1 }}/{{ steps.length }}</b>
        <b class="term name" :data-peek="step.use === 'reveal' ? undefined : step.use">{{ step.use === 'reveal' ? 'Открыть свойство' : step.use }}</b>
        <span v-for="omen in step.omens ?? []" :key="omen" class="term name" :data-peek="omen">+ {{ omen }}</span>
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

const props = defineProps<{ steps: (GoalStep & { text: string })[], at: number, spriteFor: (name: string) => string | undefined }>();
const step = computed(() => props.steps[props.at]);
</script>

<style scoped>
/* One row that shrinks to fit, and a fixed place for the words: nothing below moves. */
ol { display: flex; align-items: center; gap: 3px; height: 46px; margin: 0; padding: 0; list-style: none; }
li { flex: 1 1 0; min-width: 0; max-width: 34px; aspect-ratio: 1; border: 1px solid var(--stroke); border-radius: 8px; background: var(--card); }
li span { display: grid; place-items: center; width: 100%; height: 100%; }
img { width: 90%; height: 90%; object-fit: contain; }
li.done { opacity: .35; }
li.now { flex: none; width: 44px; max-width: none; border: 2px solid var(--accent); box-shadow: 0 0 0 3px var(--accent-wash); }
p { height: 63px; overflow: auto; margin: 4px 0 0; }
p > * { margin-right: 6px; }
.name { color: #f3e3c8; }
.term { text-decoration: underline dashed; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
</style>
