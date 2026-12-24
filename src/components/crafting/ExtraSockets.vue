<template>
  <section class="sockets page-body">
    <header class="page-head">
      <h1>Лишние дырки</h1>
      <button @click="emit('back')">← Все предметы</button>
    </header>
    <p>Вещь, на которой дырок больше, чем даёт сфера ремесленника. Ниже всё, что фильтр подсвечивает, по его же правилам.</p>

    <h2>Сколько дырок бывает</h2>
    <table>
      <thead><tr><th>Вещь</th><th>Сферой</th><th>Выпадает до</th><th>С проклятием</th></tr></thead>
      <tbody>
        <tr v-for="row in data.limits" :key="row.orb">
          <th>{{ row.classes.map((entry) => entry.ru).join(', ') }}</th>
          <td>{{ row.orb }}</td><td>{{ row.drop }}</td><td>{{ row.vaal }}</td>
        </tr>
      </tbody>
    </table>

    <h2>Как светится</h2>
    <ul class="looks">
      <li v-for="look in looks" :key="look.title">
        <span class="label" :style="look.style">{{ look.sample }}</span>
        <div><b>{{ look.title }}</b><small>{{ look.note }}</small></div>
      </li>
    </ul>

    <h2>Топ-базы поимённо: {{ data.bases.size }}</h2>
    <p>Белая или синяя, уровень предмета от {{ data.level }}, без проклятия. Рядом число дырок, с которого включается стиль S.</p>
    <p>Цену смотри по ссылкам «белые» и «синие»: это готовый поиск на трейде по этой базе с таким же числом дырок и уровнем. На трейде кликни по цене любого лота, чтобы дешёвые встали сверху. Это цены продавцов, а не продажи.</p>
    <div class="groups">
      <article v-for="group in groups" :key="group.title">
        <h3>{{ group.title }}</h3>
        <ul>
          <li v-for="base in group.bases" :key="base.name">
            <img v-if="spriteFor(base.name)" :src="spriteFor(base.name)" alt="" draggable="false">
            <span><b>{{ base.name }}</b><small v-if="base.note">{{ base.note }}</small></span>
            <strong>{{ data.bases.get(base.name) }}+</strong>
            <a v-for="entry in rarities" :key="entry.id" :href="socketTrade(base.name, entry.id, data.bases.get(base.name)!, data.level, league)" target="_blank" rel="noopener">{{ entry.title }} ↗</a>
          </li>
        </ul>
      </article>
    </div>
    <small>Уникальные вещи сюда не входят, они светятся по своей цене. На кольцах, амулетах, поясах и колчанах дырок нет.</small>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';

import { computed } from 'vue';
import catalog from '../../data/socket-bases.json';
import { extraSockets, socketTrade } from '../../studio/extra-sockets.ts';
import { labelStyle } from '../../studio/studio-look.ts';

const { rules, league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, rules: Rule[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const rarities = [{ id: 'normal', title: 'белые' }, { id: 'magic', title: 'синие' }] as const;
const data = computed(() => extraSockets(rules));

// A base added to the filter but not described here still shows up, under «Другие».
const groups = computed(() => {
  const listed = new Set(catalog.flatMap((group) => group.bases.map((base) => base.name)));
  const rest = [...data.value.bases.keys()].filter((name) => !listed.has(name)).map((name) => ({ name, note: '' }));

  return [...catalog, { title: 'Другие', bases: rest }]
    .map((group) => ({ title: group.title, bases: (group.bases as { name: string, note?: string }[]).filter((base) => data.value.bases.has(base.name)) }))
    .filter((group) => group.bases.length > 0);
});

const looks = computed(() => [
  { rule: data.value.jackpot, sample: 'Archon Crown', title: 'SSS: дырок как после удачного проклятия', note: 'Колонка «С проклятием»: любая вещь, обычная, синяя или редкая.' },
  { rule: data.value.top, sample: 'Ancestral Tiara', title: 'S: топ-база с дыркой сверх сферы', note: 'Только базы из списка ниже.' },
  { rule: data.value.extra, sample: 'Iron Hat', title: 'Зелёная рамка и значок на карте', note: 'Остальные белые и синие вещи с дыркой сверх сферы, уровень предмета от 80, без проклятия. Редкие не подсвечиваются.' },
].flatMap(({ rule, ...look }) => rule ? [{ ...look, style: labelStyle(rule) }] : []));
</script>

<style scoped>
.sockets { grid-area:2 / 2 / 3 / -1; min-width:0; overflow:auto; container-type:inline-size; color:#eff4ff; background:#131c2c; line-height:1.5; font-size:15px }
.page-head { justify-content:space-between }
h1,h2,h3,p { margin:0 }
h2 { margin-block:30px 12px; font-size:19px; font-weight:600 }
h3 { margin-bottom:8px; font-size:15px }
p { color:#93a1ba; font-size:14px }
small { display:block; font-size:12.5px; color:#93a1ba }
button { border:1px solid #2a364d; background:#1a2436; color:#dceaff; padding:7px 13px; border-radius:11px; font:inherit; font-size:14px; cursor:pointer }
table { width:100%; border-collapse:collapse; background:#1a2436 }
th,td { padding:10px 14px; border:1px solid #2a364d; text-align:left; font-weight:400 }
thead th { color:#93a1ba; font-size:13px }
td { text-align:center; font-size:20px; width:13% }
ul { list-style:none; margin:0; padding:0 }
.looks { display:grid; gap:10px }
.looks li { display:flex; align-items:center; gap:16px }
.label { flex:none; width:250px; line-height:1.3; white-space:nowrap; padding:6px 10px; border:2px solid; text-align:center }
.groups { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr)); gap:14px; margin-block:14px 20px }
article { padding:14px 16px; background:#1a2436; border:1px solid #2a364d; border-radius:14px }
article li { display:flex; align-items:center; gap:10px; min-height:44px }
article img { width:36px; height:36px; object-fit:contain }
article span { flex:1; min-width:0 }
article a { font-size:12.5px; color:#9ccaff; white-space:nowrap }
article b { font-weight:500 }
@media (max-width:800px) { .sockets { grid-area:2 / 1 } }
@container (max-width:520px) {
  th,td { padding:8px 6px; font-size:13px }
  .looks li { flex-direction:column; align-items:flex-start; gap:4px }
}
</style>
