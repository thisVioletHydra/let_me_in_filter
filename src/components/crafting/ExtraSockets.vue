<template>
  <section class="sockets page-body">
    <header class="page-head">
      <h1>Лишние дырки</h1>
      <button @click="emit('back')">← Все предметы</button>
    </header>
    <p>Белые и синие с лишней дыркой, ilvl {{ data.level }}+, без проклятия: {{ kept }} баз, которые стоит поднять. Нажми на цену, откроется такой же поиск на трейде.</p>
    <div class="list">
      <article v-for="group in groups" :key="group.title">
        <div class="columns"><h2>{{ group.title }}</h2><span class="white" aria-hidden="true">белая</span><span class="blue" aria-hidden="true">синяя</span></div>
        <ul>
          <li v-for="base in group.bases" :key="base.name">
            <img :src="base.icon" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false">
            <span class="name">
              <b>{{ base.name }}</b>
              <small><template v-if="base.note">{{ base.note }} · </template>дырок от {{ group.sockets }}</small>
            </span>
            <template v-for="entry in rarities" :key="entry.id">
              <a v-if="base.price[entry.id].chaos >= floor" :class="['price', entry.id]" :aria-label="`${base.name}, ${entry.title}: ${money(base.price[entry.id])}`" :href="socketTrade(base.name, entry.id, group.sockets, data.level, league)" target="_blank" rel="noopener">{{ money(base.price[entry.id]) }}</a>
              <span v-else class="price none">—</span>
            </template>
          </li>
        </ul>
      </article>
    </div>
    <p class="note">Цены сняты {{ checked }} ({{ prices.league }}), 1 div тогда стоил около {{ Math.round(prices.chaosPerDivine) }} chaos. Это третий по дешевизне лот продавцов, а не продажи. Варианты дешевле {{ floor }} chaos убраны.</p>
    <details>
      <summary>Убранные: {{ total - kept }} баз, где обе дешевле {{ floor }} chaos</summary>
      <p>{{ dropped.join(', ') }}.</p>
    </details>
    <details>
      <summary>Как это светится на земле</summary>
    <ul class="looks">
      <li v-for="look in looks" :key="look.title">
        <span class="label" :style="look.style">{{ look.sample }}</span>
        <div><b>{{ look.title }}</b><small>{{ look.note }}</small></div>
      </li>
    </ul>    </details>
    <details>
      <summary>Сколько дырок бывает на вещах</summary>
    <table>
      <thead><tr><th>Вещь</th><th>Сферой</th><th>Выпадает до</th><th>С проклятием</th></tr></thead>
      <tbody>
        <tr v-for="row in data.limits" :key="row.orb">
          <th>{{ row.classes.map((entry) => entry.ru).join(', ') }}</th>
          <td>{{ row.orb }}</td><td>{{ row.drop }}</td><td>{{ row.vaal }}</td>
        </tr>
      </tbody>
    </table>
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
const rarities = [{ id: 'normal', title: 'белая' }, { id: 'magic', title: 'синяя' }] as const;
const data = computed(() => extraSockets(rules));

type Price = { amount: number, currency: string, chaos: number };

// A variant cheaper than this is not worth a stop.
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
    .map((base) => ({ ...base, price: byName[base.name] })),
})).filter((group) => group.bases.length > 0)
  // The category with the most expensive find comes first.
  .sort((a, b) => best(b.bases[0].name) - best(a.bases[0].name));
const names = catalog.flatMap((group) => group.bases.map((base) => base.name));
const total = names.length;
const dropped = names.filter((name) => best(name) < floor);
const kept = total - dropped.length;

const looks = computed(() => [
  { rule: data.value.jackpot, sample: 'Archon Crown', title: 'SSS: дырок как после удачного проклятия', note: 'Колонка «С проклятием»: любая вещь, обычная, синяя или редкая.' },
  { rule: data.value.top, sample: 'Ancestral Tiara', title: 'S: вариант из списка ниже от 1 div', note: 'Белая и синяя считаются отдельно.' },
  { rule: data.value.extra, sample: 'Warlord Cuirass', title: 'Зелёная рамка: вариант из списка дешевле 1 div', note: 'Чего в списке нет, идёт по обычным правилам фильтра.' },
].flatMap(({ rule, ...look }) => rule ? [{ ...look, style: labelStyle(rule) }] : []));
</script>

<style scoped>
.sockets { grid-area:2 / 2 / 3 / -1; min-width:0; overflow:auto; container-type:inline-size; color:#eff4ff; background:#131c2c; line-height:1.5; font-size:15px }
.page-head { justify-content:space-between }
h1,h2,p { margin:0 }
h2 { font-size:16px; font-weight:600 }
p { color:#93a1ba; font-size:14px }
small { display:block; font-size:12.5px; color:#93a1ba }
button { border:1px solid #2a364d; background:#1a2436; color:#dceaff; padding:7px 13px; border-radius:11px; font:inherit; font-size:14px; cursor:pointer }
ul { list-style:none; margin:0; padding:0 }
/* Two columns of categories on a wide screen, one on a narrow one, with no holes between them. */
.list { columns:2 430px; column-gap:14px; margin-block:14px 6px }
article { break-inside:avoid; margin-bottom:14px; padding:10px 14px 4px; background:#1a2436; border:1px solid #2a364d; border-radius:14px }
.columns { display:flex; align-items:center; gap:8px; padding-bottom:8px; font-size:13px }
.columns h2 { flex:1 }
.columns span { width:92px; text-align:center }
.list li { display:flex; align-items:center; gap:8px; padding:7px 0; border-top:1px solid #2a364d }
.list img { flex:none; width:40px; height:40px; object-fit:contain }
.name { flex:1; min-width:0 }
.list b { display:block; font-weight:600; line-height:1.3 }
.price { flex:none; width:92px; padding:7px 0; text-align:center; font-size:17px; font-weight:700; white-space:nowrap; border:1px solid currentcolor; border-radius:8px }
a.price:hover { background:#2b3a55 }
.white,.price.normal { color:#e6e6e6 }
.blue,.price.magic { color:#8f8fff }
.price.none { border-color:transparent; color:#5b6880 }
.note { margin-bottom:16px; font-size:13px }
details { margin-bottom:10px }
summary { cursor:pointer; margin-bottom:8px }
.looks { display:grid; gap:10px }
.looks li { display:flex; align-items:center; gap:16px }
.label { flex:none; width:250px; line-height:1.3; white-space:nowrap; padding:6px 10px; border:2px solid; text-align:center }
table { width:100%; border-collapse:collapse; background:#1a2436 }
th,td { padding:10px 14px; border:1px solid #2a364d; text-align:left; font-weight:400 }
thead th { color:#93a1ba; font-size:13px }
td { text-align:center; font-size:20px; width:13% }
@media (max-width:800px) { .sockets { grid-area:2 / 1 } }
@container (max-width:520px) {
  .list { columns:1 }
  article { padding-inline:10px }
  .list li,.columns { gap:5px }
  .list img { width:28px; height:28px }
  .list b { font-size:13.5px }
  .price,.columns span { width:68px; font-size:13px }
  th,td { padding:8px 6px; font-size:13px }
  .looks li { flex-direction:column; align-items:flex-start; gap:4px }
}
</style>
