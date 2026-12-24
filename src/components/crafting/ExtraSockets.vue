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

    <h2>Что стоит денег: {{ kept }} из {{ total }} топ-баз</h2>
    <p>Уровень предмета от {{ data.level }}, без проклятия. Цены сняты {{ checked }} на трейде ({{ prices.league }}), 1 div тогда стоил около {{ Math.round(prices.chaosPerDivine) }} chaos. Это третий по дешевизне лот, чтобы одиночная приманка не сбивала цену. Цены продавцов, а не продажи, и быстро устаревают.</p>
    <p>В стиле S светится то, что стоит от 1 div, отдельно для белой и синей. Базы, где и белая, и синяя дешевле {{ floor }} chaos, вычеркнуты.</p>
    <div class="groups">
      <article v-for="group in groups" :key="group.title">
        <h3>{{ group.title }}</h3>
        <ul>
          <li v-for="base in group.bases" :key="base.name">
            <img :src="base.icon" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false">
            <span>
              <b>{{ base.name }}</b>
              <small>ilvl {{ data.level }}+<template v-if="base.note"> · {{ base.note }}</template> · дырок от {{ group.sockets }}</small>
              <small>
                <a v-for="entry in rarities" :key="entry.id" :href="socketTrade(base.name, entry.id, group.sockets, data.level, league)" target="_blank" rel="noopener">{{ entry.title }} {{ money(base.price[entry.id]) }} ↗</a>
              </small>
            </span>
            <strong>от {{ money(base.low) }}</strong>
          </li>
        </ul>
      </article>
    </div>
    <details>
      <summary>Вычеркнутые: {{ total - kept }} баз дешевле {{ floor }} chaos</summary>
      <p>{{ dropped.join(', ') }}. На земле они всё равно получают зелёную рамку.</p>
    </details>
    <small>Уникальные вещи сюда не входят, они светятся по своей цене. На кольцах, амулетах, поясах и колчанах дырок нет.</small>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';

import { computed } from 'vue';
import catalog from '../../data/socket-bases.json';
import prices from '../../data/socket-prices.json';
import { extraSockets, socketTrade } from '../../studio/extra-sockets.ts';
import { labelStyle } from '../../studio/studio-look.ts';

const { rules, league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, rules: Rule[] }>();
const emit = defineEmits<{ back: [] }>();
const rarities = [{ id: 'normal', title: 'белые' }, { id: 'magic', title: 'синие' }] as const;
const data = computed(() => extraSockets(rules));

type Price = { amount: number, currency: string, chaos: number };

// Below this both rarities are not worth a stop.
const floor = 10;
const byName = prices.bases as Record<string, { normal: Price, magic: Price }>;
const checked = new Date(prices.checked).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const money = (price: Price) => `${price.amount} ${price.currency}`;
const best = (name: string) => Math.max(byName[name].normal.chaos, byName[name].magic.chaos);

const groups = catalog.map((group) => ({
  title: group.title,
  sockets: group.sockets,
  bases: (group.bases as { name: string, note?: string, icon: string }[])
    .filter((base) => best(base.name) >= floor)
    .sort((a, b) => best(b.name) - best(a.name))
    .map((base) => {
      const price = byName[base.name];

      return { ...base, price, low: price.normal.chaos <= price.magic.chaos ? price.normal : price.magic };
    }),
})).filter((group) => group.bases.length > 0);
const names = catalog.flatMap((group) => group.bases.map((base) => base.name));
const total = names.length;
const dropped = names.filter((name) => best(name) < floor);
const kept = total - dropped.length;

const looks = computed(() => [
  { rule: data.value.jackpot, sample: 'Archon Crown', title: 'SSS: дырок как после удачного проклятия', note: 'Колонка «С проклятием»: любая вещь, обычная, синяя или редкая.' },
  { rule: data.value.top, sample: 'Ancestral Tiara', title: 'S: топ-база с дыркой сверх сферы', note: 'Базы из списка ниже, которые стоят от 1 div.' },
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
article li { display:flex; align-items:center; gap:12px; padding:8px 0; border-top:1px solid #2a364d }
article img { flex:none; width:44px; height:44px; object-fit:contain }
article span { flex:1; min-width:0 }
article b { font-weight:600 }
article a { margin-right:10px; color:#9ccaff; white-space:nowrap }
article strong { flex:none; font-weight:600; white-space:nowrap }
summary { cursor:pointer; margin-bottom:8px }
details { margin-bottom:16px }
@media (max-width:800px) { .sockets { grid-area:2 / 1 } }
@container (max-width:520px) {
  th,td { padding:8px 6px; font-size:13px }
  .looks li { flex-direction:column; align-items:flex-start; gap:4px }
}
</style>
