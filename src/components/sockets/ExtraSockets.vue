<template>
  <section class="sockets page-body">
    <header class="page-head">
      <h1>Лишние дырки</h1>
      <button @click="emit('back')">← Все предметы</button>
    </header>
    <p>Белые и синие с лишней дыркой, ilvl {{ data.level }}+, без проклятия: {{ kept }} баз, которые стоит поднять. Сверху самое дорогое. Нажми на цену, откроется такой же поиск на трейде.</p>
    <div class="stats">
      <StatCard v-if="cards[0]" title="Дороже всех" hero>
        <Money :unit="units[dearest.currency]" label>{{ dearest.amount }}</Money>
        <template #hint>{{ cards[0].name }} · {{ cards[0].category }}</template>
        <template #icon><img :src="cards[0].icon" alt="" referrerpolicy="no-referrer"></template>
      </StatCard>
      <StatCard title="Баз стоит поднять" tone="green">
        {{ kept }}
        <template #hint>из {{ total }}, от {{ floor }} chaos</template>
        <template #icon><CircleDot :size="22" /></template>
      </StatCard>
      <StatCard title="Цены сняты" tone="violet">
        {{ checkedShort }}
        <template #hint>лоты продавцов, не продажи</template>
        <template #icon><CalendarDays :size="22" /></template>
      </StatCard>
    </div>
    <div class="cards">
      <article v-for="card in cards" :key="card.name">
        <div class="tile" :data-peek="card.name"><img :src="card.icon" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false"></div>
        <div class="body">
          <p class="chips"><span class="chip">{{ card.category }}</span></p>
          <h2>{{ card.name }}</h2>
          <p class="facts">
            <span v-if="card.note"><Shield :size="14" />{{ card.note }}</span>
            <span><CircleDot :size="14" />дырок от {{ card.sockets }}</span>
          </p>
        </div>
        <div class="prices">
          <template v-for="entry in rarities" :key="entry.id">
            <a v-if="card.price[entry.id].chaos >= floor" :class="['price', entry.id]" :aria-label="`${card.name}, ${entry.title}: ${money(card.price[entry.id])}, открыть на трейде`" :href="socketTrade(card.name, entry.id, card.sockets, data.level, league)" target="_blank" rel="noopener">
              <span>{{ entry.title }}</span><Money :unit="units[card.price[entry.id].currency]" label>{{ card.price[entry.id].amount }}</Money><TradeMark />
            </a>
            <span v-else class="price none"><span>{{ entry.title }}</span><b>—</b></span>
          </template>
        </div>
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

import { CalendarDays, CircleDot, Shield } from 'lucide-vue-next';
import { computed } from 'vue';
import { extraSockets, socketTrade } from '../../studio/guides/extra-sockets.ts';
import { labelStyle } from '../../studio/preview/studio-look.ts';

import Money from '../shared/Money.vue';
import StatCard from '../shared/StatCard.vue';
import catalog from '../../data/socket-bases.json';
import prices from '../../data/socket-prices.json';
import TradeMark from '../shared/TradeMark.vue';

const { rules, league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, rules: Rule[] }>();
const emit = defineEmits<{ back: [] }>();
const rarities = [{ id: 'normal', title: 'белая' }, { id: 'magic', title: 'синяя' }] as const;
const data = computed(() => extraSockets(rules));

type Price = { amount: number, currency: string, chaos: number };

// A variant cheaper than this is not worth a stop.
const floor = 10;
const byName = prices.bases as Record<string, { normal: Price, magic: Price }>;
const checked = new Date(prices.checked).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const checkedShort = new Date(prices.checked).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
const units: Record<string, 'Chaos' | 'Exalted' | 'Divine'> = { chaos: 'Chaos', ex: 'Exalted', div: 'Divine' };
const money = (price: Price) => `${price.amount} ${price.currency}`;
const best = (name: string) => Math.max(byName[name].normal.chaos, byName[name].magic.chaos);

// One flat list, the most expensive base first: the question is what to pick up.
const cards = catalog.flatMap((group) => (group.bases as { name: string, note?: string, icon: string }[])
  .filter((base) => best(base.name) >= floor)
  .map((base) => ({ ...base, category: group.title, sockets: group.sockets, price: byName[base.name], top: best(base.name) })))
  .sort((a, b) => b.top - a.top);
const top = cards[0]?.price;
const dearest = top && top.magic.chaos > top.normal.chaos ? top.magic : top?.normal ?? { amount: 0, currency: 'chaos', chaos: 0 };
const names = catalog.flatMap((group) => group.bases.map((base) => base.name));
const total = names.length;
const dropped = names.filter((name) => best(name) < floor);
const kept = total - dropped.length;

const looks = computed(() => [
  { rule: data.value.jackpot, sample: 'Archon Crown', title: 'SSS: дырок как после удачного проклятия', note: 'Колонка «С проклятием» в таблице: любая вещь, даже редкая.' },
  { rule: data.value.tiers.SSS, sample: 'Ancestral Tiara', title: 'SSS: от 11 div', note: 'Вариант из списка выше. Белая и синяя считаются отдельно.' },
  { rule: data.value.tiers.SS, sample: 'Sirenscale Gloves', title: 'SS: от 2.2 div', note: 'Вариант из списка выше.' },
  { rule: data.value.tiers.S, sample: 'Imperial Greathelm', title: 'S: от 1 div', note: 'Вариант из списка выше.' },
  { rule: data.value.extra, sample: 'Warlord Cuirass', title: 'Бирюзовая: любая другая вещь с лишней дыркой', note: 'Любая база, уровень и редкость, в том числе варианты дешевле 1 div.' },
].flatMap(({ rule, ...look }) => rule ? [{ ...look, style: labelStyle(rule) }] : []));
</script>

<style scoped>
.sockets { grid-area:2 / 2 / 3 / -1; min-width:0; overflow:auto; container-type:inline-size; color:var(--text); background:var(--well); line-height:1.5; font-size:15px }
.page-head { justify-content:space-between }
h1,h2,p { margin:0 }
h2 { font-size:19px; font-weight:600; line-height:1.25 }
p { color:var(--quiet); font-size:14px }
small { display:block; font-size:12.5px; color:var(--quiet) }
button { border:1px solid var(--stroke); background:var(--card); color:var(--text); padding:7px 13px; border-radius:11px; font:inherit; font-size:14px; cursor:pointer }
ul { list-style:none; margin:0; padding:0 }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:12px; margin-top:16px }
.cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr)); gap:12px; margin-block:16px 10px }
article { display:grid; grid-template-columns:72px minmax(0,1fr); align-content:space-between; gap:10px 12px; align-items:center; padding:12px; background:var(--card); border:1px solid var(--stroke); border-radius:20px }
.tile { display:grid; place-items:center; background:var(--well); border-radius:14px; align-self:stretch; min-height:92px }
.tile img { width:56px; height:72px; object-fit:contain }
.body { min-width:0 }
.chips { display:flex; gap:8px; align-items:center; margin-bottom:6px }
.chip { padding:2px 9px; border-radius:7px; font-size:12px; font-weight:600 }
.chip { color:var(--accent); background:var(--panel-raised) }
.facts { display:flex; flex-wrap:wrap; gap:4px 14px; margin-top:6px; font-size:13px }
.facts span { display:inline-flex; align-items:center; gap:5px }
.prices { grid-column:1 / -1; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:6px }
.price { display:flex; align-items:center; gap:5px; min-width:0; padding:6px 8px; border-radius:10px; background:var(--card); font-size:13px; white-space:nowrap; text-decoration:none }
.price .catalog-price { margin-left:auto; font-size:16px; font-weight:600 }
.price .trade-mark { margin-inline-start:0 }
.price.normal { color:#e6e4de }
.price.magic { color:var(--accent) }
a.price:hover { background:var(--panel-raised) }
.price.none { color:#5b6880; background:none }
.price.none b { margin-left:auto }
.note { margin-bottom:16px; font-size:13px }
details { margin-bottom:10px }
summary { cursor:pointer; margin-bottom:8px }
.looks { display:grid; gap:10px }
.looks li { display:flex; align-items:center; gap:16px }
.label { flex:none; width:280px; line-height:1.3; white-space:nowrap; padding:6px 10px; border:2px solid; text-align:center }
table { width:100%; border-collapse:collapse; background:var(--card) }
th,td { padding:10px 14px; border:1px solid var(--stroke); text-align:left; font-weight:400 }
thead th { color:var(--quiet); font-size:13px }
td { text-align:center; font-size:20px; width:13% }
@media (max-width:800px) { .sockets { grid-area:2 / 1 } }
@container (max-width:520px) {
  .stats { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px }
  .stats > :first-child { grid-column:1 / -1 }
  article { grid-template-columns:64px minmax(0,1fr); padding:10px; border-radius:16px }
  .tile { min-height:72px }
  .tile img { width:52px; height:70px }
  h2 { font-size:16px }
  .price { gap:5px; padding:8px 10px }
  .price .catalog-price { font-size:15px }
  th,td { padding:8px 6px; font-size:13px }
  .looks li { flex-direction:column; align-items:flex-start; gap:4px }
}
@container (max-width:340px) { .prices { grid-template-columns:minmax(0,1fr) } }
</style>
