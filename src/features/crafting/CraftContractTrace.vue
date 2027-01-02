<template>
  <section class="trace">
    <h3>Gale Barrier · Voodoo Focus · ilvl 33</h3>
    <p>{{ label('Предмет из торговой вставки. Каждый ход выполняет симулятор на своей копии. Броски фиксированы для примера: это не рецепт и не прогноз шанса.', 'Real trade paste. Each move runs the simulator on its own snapshot. Draws are fixed for this example, not a recipe or an odds estimate.') }}</p>
    <p v-if="trace.error" role="alert">{{ trace.error }}</p>
    <template v-else-if="trace.rows">
      <ol class="steps">
        <li v-for="(row, i) in trace.rows" :key="row.id" :class="{ fork: !row.expected }">
          <button type="button" :aria-pressed="index === i" aria-controls="trace-outcome" @click="index = i">
            <component :is="row.expected ? ArrowRight : CornerDownRight" :size="16" aria-hidden="true" class="step-arrow" />
            <strong>{{ i + 1 }}. {{ row.currency }}</strong>
            <span :class="{ denied: !row.attempt?.ok, mismatch: !row.matches }">{{ status(row) }}</span>
          </button>
        </li>
      </ol>
      <div v-if="step" id="trace-outcome" aria-live="polite">
        <strong>{{ step.currency }}</strong><small>{{ step.omen || label('Без омена', 'No omen') }}</small>
        <p>{{ label('Из состояния', 'Starting state') }}: {{ parent }}.</p>
        <p>{{ step.attempt?.message || label('Предыдущий шаг недоступен.', 'The previous step was unavailable.') }}</p>
        <p v-if="step.before && step.attempt">{{ label('Свойств', 'Affixes') }}: {{ step.before.mods.length }} → {{ step.attempt.item.mods.length }} · {{ label('Расход валюты', 'Currency spent') }}: {{ step.attempt.ok ? 1 : 0 }}</p>
        <small v-if="step.attempt?.used.length">{{ label('Потраченные омены', 'Omens consumed') }}: {{ step.attempt.used.join(', ') }}</small>
      </div>
    </template>
  </section>
</template>
<script setup lang="ts">
import { ArrowRight, CornerDownRight } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { label } from './audit-labels.ts';
import { traceFocus } from './contract-trace.ts';

import fixture from './fixtures/gale-barrier.txt?raw';

const trace = traceFocus(fixture);
const index = ref(0);
const step = computed(() => trace.rows?.[index.value]);
const parent = computed(() => {
  const i = trace.rows?.findIndex(row => row.id === step.value?.from) ?? -1;

  return i < 0 ? label('исходный предмет', 'original item') : '#' + (i + 1) + ' ' + trace.rows?.[i]?.currency;
});
function status(row: NonNullable<typeof trace.rows>[number]) {
  if (row.attempt === undefined) return label('Недоступно', 'Unavailable');

  if (row.matches === false) return label('Расхождение!', 'Mismatch!');

  return row.attempt.ok ? label('Применено', 'Applied') : label('Отказ', 'Refused');
}
</script>
<style scoped>
.trace { color:var(--text, #e6edf6); border:1px solid #384654; border-radius:.8rem; padding:clamp(.7rem,2vw,1.2rem); background:radial-gradient(#34404c 1px,transparent 1px) 0 0/16px 16px,#161e29 }
.trace h3,.trace p { margin:0 0 .6rem }.trace p,.trace small { color:#b8c7d9 }
.steps { margin:.8rem 0;padding:0;list-style:none;display:grid;gap:4px }
.steps li {position:relative}.steps .fork{margin-left:1.3rem}
.steps button { width:100%;display:flex;gap:.55rem;align-items:center;text-align:left;border:1px solid #394859;border-radius:.4rem;background:#202b3a;color:#e1e9f5;padding:.43rem .6rem;cursor:pointer;font:inherit }
.step-arrow { flex:none;color:#afbfd2 }.steps strong { overflow-wrap:anywhere }.steps button span:last-child { margin-left:auto;color:#93d8b8;font-size:.8em }.steps button span.denied { color:#e8adab }.steps button span.mismatch {color:#ffd275}
.steps button[aria-pressed=true],.steps button:focus-visible { outline:2px solid #91c5f7;outline-offset:0 }
#trace-outcome { background:#1b2532;padding:.8rem;border-radius:.5rem }#trace-outcome small { display:block;margin-bottom:.45rem }
</style>
