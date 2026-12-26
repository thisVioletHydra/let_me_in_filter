<template>
  <span class="rating">
    <span v-for="[label, value] in ratings" :key="label" :data-level="value">
      {{ label }} <span class="marks" aria-hidden="true"><i v-for="n in 5" :key="n" :class="{ lit: n <= Number(value) }" /></span>
      <b>{{ value }}/5</b>
    </span>
  </span>
</template>
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ difficulty: number, budget: number }>();
const ratings = computed(() => [['Сложность', props.difficulty], ['Вложения', props.budget]] as const);
</script>
<style scoped>
.rating { display:grid; gap:6px; font-size:12px; font-weight:500; color:var(--text) }
.rating>span { display:grid; grid-template-columns:74px 57px auto; gap:6px; align-items:center; --level:#76e4bb }
.rating [data-level="3"] { --level:#ffcc76 }
.rating [data-level="4"],.rating [data-level="5"] { --level:#ff9189 }
.marks { display:flex; gap:2px }
i { width:9px; height:12px; background:#49516a; clip-path:polygon(0 0,55% 0,100% 50%,55% 100%,0 100%,45% 50%) }
.lit { background:var(--level) }
b { color:var(--level); font-size:11px }
</style>
