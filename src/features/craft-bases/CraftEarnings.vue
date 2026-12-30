<template>
  <section class="earnings">
    <div class="stats">
      <StatCard v-if="snapshot && best" title="Выгоднее всего" hero>
        <span>+{{ div(best.net) }}</span>
        <template #hint>{{ best.base }} · за попытку</template>
        <template #icon><img alt="" :src="art(best.base)"></template>
      </StatCard>
      <StatCard title="Баз в плюсе" tone="green">
        {{ snapshot ? inPlus : '—' }}
        <template #hint>из {{ earnings.length }} посчитанных</template>
        <template #icon><TrendingUp :size="22" /></template>
      </StatCard>
      <StatCard title="Подсвечены в фильтре" tone="violet">
        {{ selected.length }}
        <template #hint>из {{ filterBases.length }} баз</template>
        <template #icon>
          <svg viewBox="0 0 36 36" width="30" height="30" aria-hidden="true">
            <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-width="5" opacity=".25" />
            <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" pathLength="100" :stroke-dasharray="selected.length / filterBases.length * 100 + ' 100'" transform="rotate(-90 18 18)" />
          </svg>
        </template>
      </StatCard>
    </div>

    <div class="panel">
      <header>
        <h2>Что выгоднее крафтить</h2>
        <div class="only" role="group" aria-label="Что подсвечивать в фильтре">
          <button v-for="set in sets" :key="set.label" :aria-pressed="same(set.bases)" @click="save(set.bases)">{{ set.label }}</button>
        </div>
      </header>
      <table>
        <thead>
          <tr><th></th><th>Собирать</th><th>Вложить</th><th>Продать от</th><th>За попытку</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in earnings" :key="row.base">
            <td>
              <input type="checkbox" :checked="selected.includes(row.base)"
                :aria-label="'Собирать ' + row.base" @change="toggle(row.base)">
            </td>
            <td><button class="name" :title="row.ru" @click="emit('choose', row.base)"><span class="art"><img draggable="false" alt="" :src="art(row.base)"></span>{{ row.base }}</button></td>
            <td>{{ snapshot ? div(row.cost) : '—' }}</td>
            <td>{{ snapshot ? div(row.sale) : '—' }}<small v-if="snapshot" :class="{ thin: row.lots < 10 }">лотов {{ row.lots }}</small></td>
            <td v-if="snapshot" class="net" :class="row.net > 0 ? 'gain' : 'loss'">
              {{ row.net > 0 ? '+' : '' }}{{ div(row.net) }}
              <i class="bar"><i :style="{ width: share(row.net) }" /></i>
            </td>
            <td v-else>—</td>
          </tr>
          <tr v-for="base in unpricedBases" :key="base">
            <td><input type="checkbox" :checked="selected.includes(base)" :aria-label="'Собирать ' + base" @change="toggle(base)"></td>
            <td><button class="name" @click="emit('choose', base)"><span class="art"><img draggable="false" alt="" :src="art(base)"></span>{{ base }}</button></td>
            <td colspan="3"><small class="thin">цен нет, прибыль не посчитана</small></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>Расчёт по самым дешёвым объявлениям на {{ craftPriced }}, это не продажи. Где лотов меньше 10, цене веры мало. Шансы исходов приняты равными.</p>
    <p>Снятые синие базы на картах скрываются. Галочки действуют на «Скачать .filter». В общем онлайн-фильтре всегда набор «От {{ minSaleDiv }} Div»: продажа от {{ minSaleDiv }} Div и крафт в плюсе, плюс {{ unpricedBases.join(', ') }}.</p>
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { TrendingUp } from 'lucide-vue-next';
import { computed } from 'vue';
import { craftPriced } from '../../shared/data/price-dates.ts';
import { earnings } from './earnings.ts';
import { div } from './materials.ts';
import StatCard from '../../shared/components/StatCard.vue';
import { defaultBases, filterBases, minSaleDiv, saveCraftBases, useCraftBasesStore, unpricedBases } from './craft-bases.ts';

const { skipped: skippedCraftBases } = storeToRefs(useCraftBasesStore());

defineProps<{ snapshot: boolean }>();
const emit = defineEmits<{ choose: [name: string] }>();

const best = earnings[0];
const inPlus = earnings.filter(row => row.net > 0).length;
const widest = Math.max(...earnings.map(row => Math.abs(row.net)));
const share = (net: number) => Math.max(4, Math.abs(net) / widest * 100) + '%';
const selected = computed(() => filterBases.filter(base => !skippedCraftBases.value.includes(base)));
const only = (...words: string[]) => filterBases.filter(base => words.some(word => base.endsWith(word)));
const sets = [
  { label: 'От ' + minSaleDiv + ' Div', bases: defaultBases },
  { label: 'Все', bases: filterBases },
  { label: 'Только жезлы', bases: only('Wand') },
  { label: 'Только кинжалы', bases: only('Knife', 'Piercer') },
  { label: 'Только обувь', bases: only('Sabatons', 'Sandals', 'Boots') },
  { label: 'Ничего', bases: [] },
];

function same(bases: string[]): boolean {
  return bases.length === selected.value.length && bases.every(base => selected.value.includes(base));
}

function save(bases: string[]): void {
  saveCraftBases(bases);
}

function toggle(name: string): void {
  save(selected.value.includes(name) ? selected.value.filter(base => base !== name) : [...selected.value, name]);
}

function art(base: string) {
  return import.meta.env.BASE_URL + 'magic-bases/' + base.replaceAll(' ', '_') + '.webp';
}
</script>

<style scoped>
.earnings { margin:14px 0 22px }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:16px; margin-bottom:16px }
.panel { padding:16px 20px 8px; border:1px solid var(--stroke); border-radius:22px; background:var(--card); box-shadow:var(--shadow) }
header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px }
h2 { margin:0; font-size:17px; color:var(--text) }
.only { display:flex; flex-wrap:wrap; gap:2px; padding:4px; border:1px solid var(--stroke); border-radius:14px }
button { font:inherit; font-size:13px; cursor:pointer; color:var(--muted); border:0; background:transparent; padding:6px 11px; border-radius:10px }
button:hover { color:var(--text); background:var(--panel-raised) }
button[aria-pressed=true] { background:var(--accent-solid); color:white }
table { width:100%; border-collapse:collapse; font-size:14px }
th { text-align:left; font-weight:700; font-size:12px; color:var(--quiet); padding:6px }
td { padding:8px 6px; border-top:1px solid var(--stroke); white-space:nowrap }
.name { display:flex; align-items:center; gap:12px; color:var(--text); font-size:14px; font-weight:650; text-align:left; white-space:normal; padding:4px 6px }
.art { display:grid; flex:none; place-items:center; width:40px; height:40px; border-radius:12px; background:#9d8fff1f }
img { width:30px; height:34px; object-fit:contain }
input { width:17px; height:17px; cursor:pointer; accent-color:var(--accent-solid) }
small { margin-left:8px; font-size:12px; color:var(--quiet) }
.thin { color:#ffb27a }
.net { width:22%; font-weight:700 }
.gain { color:var(--gain) }
.loss { color:var(--loss) }
.bar { display:block; height:5px; margin-top:5px; border-radius:99px; background:var(--panel-raised) }
.bar i { display:block; height:100%; border-radius:99px; background:currentColor }
p { font-size:12px; color:var(--quiet); margin:10px 0 0 }
@container(max-width:620px) {
  .stats { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px }
  .stats > :first-child { grid-column:1 / -1 }
  .panel { padding:12px 8px 4px }
  table { font-size:13px }
  th,td { padding:6px 3px }
  .art { display:none }
  small { display:block; margin:0 }
}
</style>
