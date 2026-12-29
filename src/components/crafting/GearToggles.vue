<template>
  <div class="gear" role="group" aria-label="База">
    <label :class="{ off: !sockets }" :title="sockets ? `Дырок сверх обычного максимума: одна, всего ${limit + 1}` : 'На этой базе дырок не бывает'">
      <input v-model="exceptional" type="checkbox" :disabled="!sockets"> Exceptional (исключительный)
    </label>
    <label :class="{ off: !plain }" :title="plain ? 'Каждая новая вещь сразу с качеством 20%, в траты не идёт' : 'Здесь качество дают только катализаторы: кинь нужный вид'">
      <input v-model="quality" type="checkbox" :disabled="!plain"> Макс. качество 20%
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { hasPlainQuality, socketLimit } from '../../studio/crafting-sim/gear.ts';

const props = defineProps<{ cls: string }>();
const exceptional = defineModel<boolean>('exceptional', { required: true });
const quality = defineModel<boolean>('quality', { required: true });
const limit = computed(() => socketLimit(props.cls));
const sockets = computed(() => limit.value > 0);
const plain = computed(() => hasPlainQuality(props.cls));
</script>

<style scoped>
.gear { display: flex; flex: none; gap: 14px; font-size: 13px; }
label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; white-space: nowrap; }
input { margin: 0; accent-color: var(--accent); }
.off { opacity: .45; cursor: help; }
</style>
