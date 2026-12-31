<template>
  <div class="gear" role="group" aria-label="База">
    <button type="button" :aria-pressed="exceptional && sockets" :aria-disabled="!sockets" :title="sockets ? `Дырок на одну больше обычного максимума: всего ${limit + 1}` : 'На этой базе дырок не бывает'" @click="sockets && (exceptional = !exceptional)">
      <img v-if="spriteFor('Artificer\'s Orb')" :src="spriteFor('Artificer\'s Orb')" alt=""><CircleDot v-else :size="20" />
      <span>Exceptional<small>исключительный</small></span><i class="switch" aria-hidden="true" />
    </button>
    <button type="button" :aria-pressed="quality && plain" :aria-disabled="!plain" :title="plain ? 'Каждая новая вещь сразу с качеством 20%, в траты не идёт' : 'Здесь качество дают только катализаторы: кинь нужный вид'" @click="plain && (quality = !quality)">
      <img v-if="spriteFor('Blacksmith\'s Whetstone')" :src="spriteFor('Blacksmith\'s Whetstone')" alt=""><Gem v-else :size="20" />
      <span>Макс. качество<small>20%</small></span><i class="switch" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup lang="ts">
// Two switches of the base, framed in orange when on, as the omens are.
import { CircleDot, Gem } from 'lucide-vue-next';
import { computed } from 'vue';
import { hasPlainQuality, socketLimit } from './sim/index.ts';

const props = defineProps<{ cls: string, spriteFor: (name: string) => string | undefined }>();
const exceptional = defineModel<boolean>('exceptional', { required: true });
const quality = defineModel<boolean>('quality', { required: true });
const limit = computed(() => socketLimit(props.cls));
const sockets = computed(() => limit.value > 0);
const plain = computed(() => hasPlainQuality(props.cls));
</script>

<style scoped>
.gear { display: flex; flex: none; gap: 8px; }
button { display: flex; align-items: center; gap: 8px; height: 40px; padding: 2px 12px 2px 8px; border: 2px solid var(--stroke); border-radius: 12px; background: var(--card); color: inherit; font: inherit; font-size: 13px; line-height: 1.15; text-align: left; white-space: nowrap; cursor: pointer; }
button:hover { border-color: #c49b68; }
button[aria-pressed="true"] { border-color: #f08a24; background: #f08a2422; box-shadow: 0 0 0 1px #f08a24; }
button[aria-disabled="true"] { border-color: var(--stroke); opacity: .45; cursor: help; }
small { display: block; color: var(--muted); font-size: 10.5px; }
.switch { width: 24px; height: 14px; position: relative; flex: none; border-radius: 99px; background: var(--stroke); }
.switch::before { content: ''; position: absolute; inset: 2px auto 2px 2px; width: 10px; border-radius: 50%; background: var(--muted); transition: transform .23s cubic-bezier(.34,1.56,.64,1), background .15s; }
button[aria-pressed="true"] .switch { background: #f08a24; }
button[aria-pressed="true"] .switch::before { transform: translateX(10px); background: #fff; }
@media (max-width: 800px) { button { gap: 4px; font-size: 12px; padding-inline: 6px; } img { width: 23px; } }
@media (prefers-reduced-motion: reduce) { .switch::before { transition: none; } }
img { width: 28px; height: 28px; object-fit: contain; }
</style>
