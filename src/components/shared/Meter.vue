<template>
  <div class="meter" :style="{ '--tone': tone }" :title="'Сложность ' + effort + '/10'"><i v-for="n in 10" :key="n" :class="{ on: n <= effort }"></i></div>
</template>

<script setup lang="ts">
const props = defineProps<{ effort: number }>();
// Green up to 3, amber up to 6, red above.
const tone = props.effort <= 3 ? '#8fd18a' : props.effort <= 6 ? '#f1c27d' : '#f08a8a';
</script>

<style scoped>
.meter { display: flex; gap: 3px; }
.meter i { width: 12px; height: 8px; border-radius: 3px; background: #ffffff14; }
.meter i.on { background: var(--tone); box-shadow: 0 0 6px color-mix(in srgb, var(--tone) 50%, transparent); }
</style>
