<template>
  <section class="targets">
    <h3>Цель · 1 Divine после расходов</h3>
    <p>Кандидаты для проверки. Прибыль в 1 Div пока не подтверждена. Сначала сравни несколько похожих лотов, потом решай, тратить ли сущность.</p>
    <nav aria-label="Тип основы">
      <button v-for="row in targets" :key="row.base" :aria-pressed="active === row" @click="active = row">{{ row.label }}</button>
    </nav>
    <div class="route">
      <div>
        <small>01　Синяя · ilvl {{ active.level }}+</small>
        <button @click="emit('copy', name)">{{ name }} <Copy /></button>
        <button @click="emit('copy', active.input[language])">{{ active.input[language] }} <Copy /></button>
        <a :href="link(false)" target="_blank" rel="noopener">Цена основы ↗</a>
      </div>
      <div>
        <small>02　Одна сущность</small>
        <button @click="emit('copy', material)">
          <img draggable="false" :src="spriteFor(active.essence)" alt="">{{ material }} <Copy />
        </button>
        <small>Проверь курс на бирже в игре</small>
      </div>
      <div>
        <small>03　На редкой добавится</small>
        <button @click="emit('copy', active.added[language])">{{ active.added[language] }} <Copy /></button>
        <a :href="link(true)" target="_blank" rel="noopener">Цена результата ↗</a>
      </div>
    </div>
    <p>{{ active.note }}</p>
    <small v-if="snapshot">Instant Buyout · 23.12.2026 · {{ active.history }}</small>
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
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { Copy } from 'lucide-vue-next';
import { computed, ref, shallowRef, watch } from 'vue';
import { margin, targets } from '../../studio/crafting/targets.ts';
import { craftTrade } from '../../studio/crafting/trade.ts';
import { local } from './material-name.ts';

const { language, league, found } = defineProps<{
  found?: string
  league: string
  language: ClientLanguage
  snapshot: boolean
  spriteFor: (name: string) => string | undefined
}>();
const emit = defineEmits<{ copy: [text: string] }>();
const active = shallowRef(targets[0]);
const labels = ['Основа', 'Сущность', 'Редкая вещь'];
const values = ref(['', '', '']);
const name = computed(() => language === 'EN' ? active.value.base : active.value.ru);
const material = computed(() => local(active.value.essence, language));
const delta = computed(() => {
  const [before, cost, after] = values.value.map(value => Number(value.replace(',', '.')));

  return margin(before, cost, after);
});

watch(() => found, name => {
  const row = targets.find(item => item.base === name);

  if (row) active.value = row;
}, { immediate: true });

watch([active, () => league], () => {
  values.value = ['', '', ''];
});

function link(finished: boolean) {
  return craftTrade(active.value, league, language, false, finished);
}
</script>

<style scoped>
.targets { margin:24px 0 36px; padding:clamp(14px,2vw,26px); background:#1c293e; border:1px solid #384863; border-radius:18px }
h3 { margin:0 }
nav, button { display:flex; gap:8px; align-items:center }
nav { flex-wrap:wrap }
button, input, a { font:inherit; color:#dbeaff }
button { background:transparent; border:0; padding:6px 0; cursor:pointer; text-align:left }
nav button, a { background:#30415d; padding:6px 13px; border-radius:20px; text-decoration:none; display:inline-block }
nav button[aria-pressed=true] { background:#adceff; color:#10223c }
button:hover, a:hover { text-decoration:underline }
.route { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr)); gap:18px; margin:22px 0 }
.route div { display:flex; flex-direction:column; align-items:flex-start; gap:6px }
a { margin-top:auto }
img { width:36px; height:36px; object-fit:contain }
svg { width:15px; flex:none }
label, small, p { color:#b7c5dd }
input { display:block; margin-top:6px; width:100%; box-sizing:border-box; background:#111c30; border:1px solid #435673; border-radius:9px; padding:9px }
strong { color:#ffcc93 }
.hit { color:#85e5c1 }
</style>
