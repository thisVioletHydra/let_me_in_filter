<template>
  <button type="button" class="lab-entry" aria-haspopup="dialog" @click="show">◇ Ваал-лаборатория</button>
  <dialog ref="panel" aria-labelledby="vaal-lab-title" class="lab" @click.self="close">
    <div class="sheet">
      <header><h2 id="vaal-lab-title">Ваал-лаборатория</h2><button type="button" aria-label="Закрыть" @click="close">×</button></header>
      <p>Примеряй исходы без траты сфер. Предмет в мастерской останется прежним.</p>
      <nav aria-label="Сфера"><button v-for="tab in tabs" :key="tab" type="button" :aria-pressed="mode === tab" @click="mode = tab">{{ tab }}</button></nav>
      <template v-if="mode === tabs[0]">
        <p><b>Vaal Cultivation Orb</b> заменяет до двух свойств осквернённого ваальского уника. У обычного уника меняется сама вещь на осквернённый уник того же класса.</p>
        <label>Поиск уника<input v-model="query" type="search" placeholder="Например, Flesh Poppet"></label>
        <label v-if="matches.length">Предмет · найдено {{ matches.length }}<select :value="entry?.name" @change="choose"><option v-for="row in matches" :key="row.slug">{{ row.name }}</option></select></label>
        <p v-else>Такого имени в таблице нет.</p>
        <template v-if="entry">
          <label>Посмотреть возможное свойство<select :value="selected" @change="chosen = ($event.target as HTMLSelectElement).value"><option v-for="value in entry.outcomes" :key="value">{{ value }}</option></select></label>
          <article><small>{{ entry.name }} · возможная строка</small><strong>{{ selected }}</strong></article>
          <p>{{ preview?.message || 'Это каталог исходов, не прогноз броска. Вероятности и выбор удаляемых строк не опубликованы.' }}</p>
          <small v-if="entry.slug === 'The_Flesh_Poppet'">У уже выпавшего талисмана диапазоны могут отличаться от таблицы. Вставленная вещь сохраняет свои значения.</small>
          <a :href="'https://poe2db.tw/us/' + entry.slug" target="_blank" rel="noopener noreferrer">Таблица {{ entry.name }} ↗</a>
        </template>
        <small v-if="entry?.name === 'Rathpith Globe'">Два старых варианта от максимума маны исключены. У составного свойства строки меняются вместе.</small>
        <small v-if="entry?.name === 'Redflare Conduit'">Потерю зарядов при максимуме нельзя удалить культивацией.</small>
        <a href="https://pathofexile2.com/community/post/683/comment/1831" target="_blank" rel="noopener noreferrer">Поправки GGG · патч 1.0.0 ↗</a>
        <a href="https://poe2db.tw/us/Vaal_Cultivation_Orb#CultivatedUniques" target="_blank" rel="noopener noreferrer">PoE2DB · полный каталог ↗</a>
      </template>
      <template v-else>
        <p><b>Architect’s Orb</b> меняет уже осквернённое снаряжение или самоцвет либо уничтожает его. Это не культивация.</p>
        <nav aria-label="Примерить исход"><button type="button" :aria-pressed="branch === 'survived'" @click="branch = 'survived'">Предмет уцелел</button><button type="button" :aria-pressed="branch === 'destroyed'" @click="branch = 'destroyed'">Предмет уничтожен</button></nav>
        <article v-if="architect?.ok !== false"><small>Выбранный сценарий · не случайный ролл</small><strong>{{ branch === 'survived' ? 'Twice Corrupted' : 'Предмет потерян' }}</strong></article>
        <p>{{ architect?.message || 'Шансы не подтверждены. Здесь нет ставки 50/50.' }}</p>
        <a href="https://poe2db.tw/us/Architects_Orb" target="_blank" rel="noopener noreferrer">Описание сферы ↗</a>
      </template>
      <footer><button type="button" @click="close">Esc · закрыть</button></footer>
    </div>
  </dialog>
</template>
<script setup lang="ts">
import type { Item } from './sim/index.ts';

import { computed, ref, useTemplateRef } from 'vue';
import { cultivatedUniques, previewArchitect, previewCultivation } from './sim/index.ts';

const props = defineProps<{ item?: Item }>();
const tabs = ['Культиватор', 'Архитектор'] as const;
const panel = useTemplateRef<HTMLDialogElement>('panel');
const mode = ref<typeof tabs[number]>(tabs[0]);
const query = ref('');
const name = ref('The Flesh Poppet');
const chosen = ref('');
const branch = ref<'survived' | 'destroyed'>('survived');
const matches = computed(() => cultivatedUniques.filter(row => row.name.toLowerCase().includes(query.value.trim().toLowerCase())));
const entry = computed(() => matches.value.find(row => row.name === name.value) ?? matches.value[0]);
const selected = computed(() => entry.value?.outcomes.find(text => text === chosen.value) ?? entry.value?.outcomes[0] ?? '');
const preview = computed(() => props.item && props.item.name === entry.value?.name ? previewCultivation(props.item, selected.value) : undefined);
const architect = computed(() => props.item && previewArchitect(props.item, branch.value));
function show(): void {
  query.value = '';
  chosen.value = '';
  name.value = props.item?.name && cultivatedUniques.some(row => row.name === props.item?.name) ? props.item.name : 'The Flesh Poppet';
  panel.value?.showModal();
}
function choose(event: Event): void {
  name.value = (event.target as HTMLSelectElement).value;
  chosen.value = '';
}
function close(): void {
  panel.value?.close();
}
</script>
<style scoped>
.lab{width:min(34rem,calc(100vw - 2rem));max-height:85dvh;box-sizing:border-box;overflow:auto;color:#eee3da;background:#211b20;border:1px solid #917379;border-radius:14px;padding:0}
.lab::backdrop{background:#100c13aa}
.sheet{padding:1rem;display:grid;gap:.85rem;text-align:left}
header,nav,footer{display:flex;gap:.45rem;align-items:center}header{justify-content:space-between}h2,p{margin:0}label,article{display:grid;gap:.35rem}article{padding:.8rem;border-left:3px solid #ca6873;background:#33252b}article strong{color:#ffbdbe}small{color:#d1bfbd}nav button[aria-pressed=true]{border-color:#e59383;color:#ffd2c8}select,input{display:block;max-width:100%;min-width:0;width:100%;box-sizing:border-box;padding:.45rem;color:inherit;background:#211b20}a{color:#eaba9e}footer button{color:#edaa75}
</style>
