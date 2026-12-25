<template>
  <li class="step-card">
    <span class="step-no" aria-hidden="true">{{ number }}</span>
    <h3 v-if="typeof step !== 'string'"><ItemText :text="step.heading" /></h3>
    <p><ItemText :text="typeof step === 'string' ? step : step.text" /></p>
  </li>
</template>

<script setup lang="ts">
import ItemText from '../shared/ItemText.vue';

defineProps<{ number: number, step: string | { heading: string, text: string } }>();
</script>

<style scoped>
.step-card { display:grid; grid-template-columns:30px minmax(0,1fr); gap:5px 14px; padding:18px 0; list-style:none; align-items:start }
.step-card + .step-card { border-top:1px solid #354359 }
.step-no { display:grid; place-items:center; width:28px; height:28px; border-radius:8px; color:#ffcd94; background:#443831; font-weight:750 }
h3 { margin:0; font-size:16px; line-height:28px; text-wrap:balance }
p { grid-column:2; color:#d2dcef; margin:0; max-width:76ch; font-size:15px; line-height:1.6; text-wrap:pretty; overflow-wrap:anywhere }
@container (min-width:880px) {
  .step-card:has(h3) { grid-template-columns:30px 23% minmax(0,1fr); gap:18px }
  h3 { line-height:1.45 }
  h3 + p { grid-column:3 }
}
@container (max-width:500px) {
  .step-card { gap:9px; padding:15px 0 }
  .step-card p { grid-column:1/-1 }
}
</style>
