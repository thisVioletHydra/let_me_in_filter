<template>
  <section class="targets">
    <CraftSieve :name="'target-' + active.kind" />
    <div class="route">
      <div>
        <small>01　Синяя · ilvl {{ active.level }}+</small>
        <button :title="active.ru" @click="emit('copy', name)">{{ name }} <Copy /></button>
        <button :title="active.input.RU" @click="emit('copy', active.input.EN)">{{ active.input.EN }} <Copy /></button>
        <a :href="link(false)" target="_blank" rel="noopener">Цена основы<TradeMark /></a>
      </div>
      <div>
        <small>02　Расходник</small>
        <button @click="emit('copy', material)" :data-peek="active.essence">
          <img draggable="false" :src="spriteFor(active.essence)" alt="">{{ material }} <Copy />
        </button>
        <small>Проверь курс на бирже в игре</small>
      </div>
      <div>
        <small>03　Новое свойство</small>
        <button :title="active.added.RU" @click="emit('copy', active.added.EN)">{{ active.added.EN }} <Copy /></button>
        <a :href="link(true)" target="_blank" rel="noopener">Цена результата<TradeMark /></a>
      </div>
    </div>
    <p>{{ active.note }}</p>
    <h3>Расчёт прибыли</h3>
    <p>Цель — 1 Divine после расходов. Доходность пока не подтверждена.</p>
    <small v-if="snapshot">Instant Buyout · {{ craftPriced }} · {{ active.history }}</small>
    <div class="route">
      <label v-for="(label, i) in labels" :key="label">{{ label }} · Div
        <input v-model="values[i]" inputmode="decimal" placeholder="Введи цену">
      </label>
    </div>
    <strong v-if="delta !== null" :class="{ hit: delta >= 1 }">
      {{ delta >= 1 ? 'Порог достигнут' : 'Ниже цели' }} · {{ delta.toLocaleString('ru', { maximumFractionDigits: 6 }) }} Div по ценам объявлений
    </strong>
    <small v-else>Для найденной базы укажи, за сколько её можно продать синей. Из цены редкой вещи вычитаются основа и сущность.</small>
  </section>
</template>

<script setup lang="ts">

import { craftPriced } from '../../data/price-dates.ts';
import { Copy } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';
import { margin, targets } from '../../studio/crafting/targets.ts';
import { craftTrade } from '../../studio/crafting/trade.ts';

import CraftSieve from './CraftSieve.vue';
import TradeMark from '../shared/TradeMark.vue';

const { league, active } = defineProps<{
  active: typeof targets[number]
  league: string
  snapshot: boolean
  spriteFor: (name: string) => string | undefined
}>();
const emit = defineEmits<{ copy: [text: string] }>();

const labels = ['Основа', 'Сущность', 'Редкий предмет'];
const values = ref(['', '', '']);
const name = computed(() => active.base);
const material = computed(() => active.essence);
const delta = computed(() => {
  const [before, cost, after] = values.value.map(value => Number(value.replace(',', '.')));

  return margin(before, cost, after);
});

watch(() => league, () => {
  values.value = ['', '', ''];
});

function link(finished: boolean) {
  return craftTrade(active, league, false, finished);
}
</script>

<style scoped>
.targets { margin:24px 0 36px; padding:clamp(14px,2vw,26px); background:var(--card); border:1px solid var(--stroke); border-radius:18px }
h3 { margin:0 }
button { display:flex; gap:8px; align-items:center }
button, input, a { font:inherit; color:var(--text) }
button { background:transparent; border:0; padding:6px 0; cursor:pointer; text-align:left }
a { background:var(--panel-raised); padding:6px 13px; border-radius:20px; text-decoration:none; display:inline-block }
button:hover, a:hover { text-decoration:underline }
.route { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr)); gap:18px; margin:22px 0 }
.route div { display:flex; flex-direction:column; align-items:flex-start; gap:6px }
a { margin-top:auto }
img { width:36px; height:36px; object-fit:contain }
svg { width:15px; flex:none }
label, small, p { color:var(--muted) }
input { display:block; margin-top:6px; width:100%; box-sizing:border-box; background:var(--card); border:1px solid var(--stroke); border-radius:9px; padding:9px }
strong { color:#ffcc93 }
.hit { color:#85e5c1 }
</style>
