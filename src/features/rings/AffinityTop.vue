<template>
  <section>
    <div class="toolbar">
      <select v-model="index" aria-label="Билд">
        <option v-for="(item, position) in builds" :key="item.title" :value="position">{{ item.title }}</option>
      </select>
      <button v-for="mode in [false,true]" :key="String(mode)" :aria-pressed="greater === mode" @click="greater = mode">{{ mode ? 'С Greater' : 'Без Greater' }}</button>
      <span>{{ results.length.toLocaleString('ru') }} комбинаций</span>
    </div>
    <p>{{ build.why }}</p>
    <p class="note">Показан последний бонус каждой ступени. Число после × — сколько вещей с тегом нужно для него.</p>
    <p v-if="current" class="rating">В конструкторе · {{ current.score }} из {{ greater ? 100 : 70 }} баллов · место {{ place }} с учётом равных результатов</p>
    <details>
      <summary>Как считается рейтинг</summary>
      <p>Оценка потенциала при открытых бонусах. Для каждого билда выбраны три приоритета на ступень. Остальные получают 0. При равенстве выше сочетание с меньшим числом разных тегов. Баллы не измеряют DPS или спрос.</p>
      <p v-for="(names, tier) in build.priority" :key="tier">{{ tiers[tier] }} · {{ ['25 / 20 / 15','45 / 33 / 22','30 / 25 / 20'][tier] }} — {{ names.join(' → ') }}</p>
    </details>
    <article v-for="(row, position) in results.slice(0,5)" :key="position">
      <header><strong>№{{ position + 1 }} · {{ row.score }} баллов</strong>
        <span>{{ row.tags === 1 ? 'Один общий тег' : 'Разных тегов — ' + row.tags }}</span>
        <button @click="$emit('choose',row.items.map(item => item.name))">В конструктор ↗</button>
      </header>
      <p v-if="row.tags < row.items.length" class="note">Совпадающие теги считаются вместе. {{ shared(row.items) }}</p>
      <div class="mods">
        <div v-for="item in row.items" :key="item.name">
          <small>{{ item.name.split(' ')[0] }} · {{ item.tag }} × {{ item.effects.length }}</small>
          <h3>{{ shortName(item) }}</h3>
          <ModTerm :en="item.effectsEn.at(-1) ?? ''" :ru="item.effects.at(-1) ?? ''" />
        </div>
      </div>
    </article>
    <details>
      <summary>Рынок · {{ offerCount }} объявлений с Subdual без Greater</summary>
      <p>Снимок из присланной выборки. Это запрошенные цены в DIV. По ним нельзя судить о продажах или спросе на другие комбинации.</p>
      <button v-for="row in offers" :key="row.lesser" @click="$emit('choose', ['Lesser '+row.lesser+' Affinity','Moderate Subdual Affinity'])">
        {{ row.lesser }} · {{ row.count }} шт. · {{ row.low }}–{{ row.high }} · медиана {{ row.median }}
      </button>
    </details>
  </section>
</template>
<script setup lang="ts">
import type { Combination } from './affinity-ranking.ts';

import { computed, ref, watch } from 'vue';
import { tiers } from './affinity.ts';
import { builds, offerCount, rank, shortName } from './affinity-ranking.ts';

import offers from './data/affinity-offers.json';
import ModTerm from '#shared/components/ModTerm.vue';

const props = defineProps<{ names: string[] }>();
defineEmits<{ choose: [names: string[]] }>();

const index = ref(0);
const greater = ref(Boolean(props.names[2]));
watch(() => props.names[2], value => {
  greater.value = Boolean(value);
});

function shared(items: Combination) {
  const repeated = items.filter(item => items.some(other => other !== item && other.tag === item.tag));
  const threshold = Math.max(...repeated.map(item => item.effects.length));

  return 'При ' + threshold + ' вещах с тегом ' + repeated[0].tag + ' откроются все бонусы этого тега.';
}

const build = computed(() => builds[index.value]);
const results = computed(() => rank(build.value, greater.value));
const current = computed(() => results.value.find(row => row.items.length === props.names.filter(Boolean).length && row.items.every((item, slot) => item.name === props.names[slot])));
const place = computed(() => {
  const match = current.value;

  return match ? results.value.findIndex(row => row.score === match.score && row.tags === match.tags) + 1 : 0;
});
</script>
<style scoped>
.toolbar,header { display:flex; align-items:center; gap:9px; flex-wrap:wrap }
button,select { background:var(--panel-raised); border:1px solid var(--stroke); border-radius:9px; color:inherit; font:inherit; padding:8px 12px; cursor:pointer; max-width:100% }
button:hover,select:hover { border-color:var(--accent) }
button[aria-pressed=true] { background:#544be0 }
article,details { margin:12px 0; padding:14px 18px; background:var(--panel); border:1px solid var(--line); border-radius:13px }
article:first-of-type { border-color:#ab8152; background:linear-gradient(110deg,#352d30,var(--panel)) }
header button { margin-left:auto }
strong,h3 { color:#ffcf95; margin:3px 0; font-size:16px }
small,span,details { color:var(--muted) }
.mods { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr)); gap:15px; margin-top:10px }
.mods div { border-top:1px solid #ffffff20; padding-top:9px }
.note { color:var(--muted); font-size:13px }
.rating { color:#86e3cc }
summary { cursor:pointer }
details button { margin:4px }
</style>
