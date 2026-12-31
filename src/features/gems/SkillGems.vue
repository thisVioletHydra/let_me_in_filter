<template>
  <section class="gem-page" aria-labelledby="skill-gems-title">
    <div class="inner page-body">
      <header class="page-head">
        <h1 id="skill-gems-title">Камни умений</h1>
        <div class="kinds" role="group" aria-label="Вид умений">
          <button :aria-pressed="!spirit" @click="view = ''">Умения</button>
          <button :aria-pressed="spirit" @click="view = 'spirit'">Умения за дух</button>
        </div>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <p class="note">Множитель показывает, во сколько раз готовый камень с 5 гнёздами дороже обычного неогранённого камня 20 уровня ({{ gemBase[kind].name }}). По лотам на трейде на {{ gemDate }}.</p>
      <div class="mobile-sort">
        <label for="gem-sort">Сортировка</label>
        <select id="gem-sort" v-model="mobileSort">
          <option v-for="option in sortOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <table>
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.title" scope="col" :class="column.sort" :aria-sort="column.sort === sorted.by ? (sorted.down ? 'descending' : 'ascending') : undefined">
              <button v-if="column.sort" @click="sortBy(column.sort)">
                <span class="title"><strong>{{ column.title }}</strong> <small v-if="column.extra">{{ column.extra }}</small></span><component :is="column.sort !== sorted.by ? ArrowUpDown : sorted.down ? ArrowDown : ArrowUp" :size="13" aria-hidden="true" />
              </button>
              <template v-else>{{ column.title }}</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.name">
            <th scope="row" class="name">
              <SheetIcon :file="icon(row.name)" :size="36" lazy />
              <span>
                <ModTerm :en="row.name" :ru="row.ru" />
                <small :title="gemMeta(row.name)?.tagsRu.join(', ')">{{ gemMeta(row.name)?.tags.slice(0, 3).join(', ') }}</small>
              </span>
            </th>
            <td class="demand">
              <span class="pill" :class="demand(row).tone" :title="demand(row).range"><component :is="demand(row).icon" :size="13" aria-hidden="true" />{{ demand(row).title }}</span>
            </td>
            <td v-for="variant in gemVariants" :key="variant.key" :class="variant.key">
              <div class="cell">
                <span class="label"><strong>{{ heads[variant.key].title }}</strong> <small>{{ heads[variant.key].extra }}</small></span>
                <span v-if="row[variant.key]" class="offer" :title="`Лотов на трейде: ${row[variant.key]!.count}`">
                  <b>×{{ roundShort(gemTimes(row[variant.key]!, kind)).toLocaleString('ru') }}</b>
                  <span class="price">≈ <Money :unit="price(row[variant.key]!).unit" label>{{ price(row[variant.key]!).amount }}</Money></span>
                </span>
                <span v-else class="none" :title="`Меньше ${gemSellers} продавцов с похожей ценой`">мало продавцов</span>
                <a :href="gemTrade(row.name, variant)" target="_blank" rel="noopener" :aria-label="`Трейд: ${row.name}, ${variant.level} уровень, ${variant.quality}% качества`">на трейде<TradeMark /></a>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { GemKind, GemPrice, GemRow } from './gem-prices.ts';

import { useQuery } from '@tanstack/vue-query';
import { marketQuery } from '#app/queries.ts';
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, Flame, ThumbsUp, Trash2 } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { approximatePrice, roundShort } from '#shared/studio/approximate-price.ts';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { gemBase, gemDate, gemLiked, gemSellers, gemTimes, gemTrade, gemVariants, gemWanted, topGems } from './gem-prices.ts';

import meta from './data/gem-meta.json';
import SheetIcon from '#shared/components/SheetIcon.vue';
import ModTerm from '#shared/components/ModTerm.vue';
import Money from '#shared/components/Money.vue';
import TradeMark from '#shared/components/TradeMark.vue';

registerPhrases({
  'Камень: A–Z': 'Gem: A–Z',
  'Камень: Z–A': 'Gem: Z–A',
  '21/20: сначала дорогие': '21/20: highest price first',
  '21/20: сначала дешёвые': '21/20: lowest price first',
  '20/23: сначала дорогие': '20/23: highest price first',
  '20/23: сначала дешёвые': '20/23: lowest price first',
});

const emit = defineEmits<{ back: [] }>();
// The address names the tab: /skill-gems or /skill-gems/spirit.
const view = defineModel<string>({ required: true });
const spirit = computed(() => view.value === 'spirit');
const kind = computed<GemKind>(() => spirit.value ? 'spirit' : 'skill');
const rows = computed(() => topGems(kind.value));
const price = (offer: GemPrice) => approximatePrice(gemTimes(offer, kind.value), base.value[kind.value], base.value.chaos);
const main = (row: GemRow) => gemTimes(row.main!, kind.value);
const demand = (row: GemRow) => {
  if (main(row) >= gemWanted) return { title: 'Все хотят', range: `от ×${gemWanted}`, icon: Flame, tone: 'hot' };

  if (main(row) >= gemLiked) return { title: 'Хорошо берут', range: `×${gemLiked}–${gemWanted}`, icon: ThumbsUp, tone: 'good' };

  return { title: 'Мусор', range: `меньше ×${gemLiked}`, icon: Trash2, tone: 'junk' };
};

type Sort = 'name' | 'main' | 'alt';

// Each price column is named by what sets it apart, the rest of the variant stays small beside it.
const heads = { main: { title: '21 уровень', extra: '20% качества' }, alt: { title: '23% качества', extra: '20 уровень' } };
const columns: { title: string, extra?: string, sort?: Sort }[] = [
  { title: 'Камень', sort: 'name' },
  { title: 'Спрос по цене' },
  ...gemVariants.map(variant => ({ ...heads[variant.key], sort: variant.key })),
];
const sorted = ref<{ by: Sort, down: boolean }>({ by: 'main', down: true });
// Prices start from the dearest, names from A. Gems without a price stay at the bottom either way.
const sortBy = (by: Sort) => sorted.value = { by, down: sorted.value.by === by ? !sorted.value.down : by !== 'name' };
const sortOptions: { value: string, label: string, by: Sort, down: boolean }[] = [
  { value: 'name-asc', label: 'Камень: A–Z', by: 'name', down: false },
  { value: 'name-desc', label: 'Камень: Z–A', by: 'name', down: true },
  { value: 'main-desc', label: '21/20: сначала дорогие', by: 'main', down: true },
  { value: 'main-asc', label: '21/20: сначала дешёвые', by: 'main', down: false },
  { value: 'alt-desc', label: '20/23: сначала дорогие', by: 'alt', down: true },
  { value: 'alt-asc', label: '20/23: сначала дешёвые', by: 'alt', down: false },
];
const mobileSort = computed({
  get: () => sorted.value.by + (sorted.value.down ? '-desc' : '-asc'),
  set: (value: string) => {
    const option = sortOptions.find(entry => entry.value === value);

    if (option) sorted.value = { by: option.by, down: option.down };
  },
});
const list = computed(() => {
  const { by, down } = sorted.value;
  const sign = down ? -1 : 1;

  return [...rows.value].sort((a, b) => {
    if (by === 'name') return sign * a.name.localeCompare(b.name);

    if (!a[by] || !b[by]) return Number(!a[by]) - Number(!b[by]);

    return sign * (a[by].amount - b[by].amount);
  });
});

const gemMeta = (name: string) => (meta as Record<string, { icon: string, tags: string[], tagsRu: string[] }>)[name];
const icon = (name: string) => 'gem-icons/' + gemMeta(name)?.icon;

// The site refreshes market.json itself. The stored base prices stand in until it loads.
const { data: market } = useQuery({ ...marketQuery, staleTime: 30 * 60_000 });
const base = computed(() => {
  const price = (name: string, level?: number) => market.value?.quotes.find(quote => quote.name === name && quote.gemLevel === level && quote.divines && quote.divines > 0)?.divines;
  const chaos = price('Chaos Orb');

  return {
    skill: price(gemBase.skill.name, 20) ?? gemBase.skill.divines,
    spirit: price(gemBase.spirit.name, 20) ?? gemBase.spirit.divines,
    chaos: chaos ? 1 / chaos : gemBase.chaos,
  };
});
</script>

<style scoped>
.gem-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1240px; margin: 0 auto; padding: 20px clamp(16px, 4cqw, 56px) 64px; }
.page-head { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
h1 { margin: 0; font-size: 22px; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; border-radius: 999px; background: var(--card); }
button:hover { background: var(--panel-raised); }
button[aria-pressed=true] { background: var(--accent); color: var(--canvas); }
#app .page-head { margin-bottom: 20px; }
.kinds { display: flex; gap: 4px; margin-right: auto; padding: 4px; border-radius: 999px; background: var(--card); }
.kinds button { padding: 8px 18px; font-weight: 600; }
.kinds button:not([aria-pressed=true]) { background: transparent; }
.back { display: grid; place-items: center; width: 44px; height: 44px; }
.note { max-width: 900px; margin: 0 0 14px; color: var(--muted); }
table { width: 100%; max-width: 1100px; border: 1px solid var(--stroke); border-collapse: separate; border-spacing: 0; border-radius: 16px; background: var(--card); }
th, td { padding: 8px 14px; border-bottom: 1px solid var(--stroke); text-align: left; vertical-align: middle; }
tbody tr:last-child > * { border-bottom: 0; }
tbody tr:hover > * { background: var(--panel-raised); }
thead th { position: sticky; z-index: 1; top: 0; background: var(--panel-raised); color: var(--muted); font-size: 12px; font-weight: 700; }
thead th:first-child { border-radius: 15px 0 0; }
thead th:last-child { border-radius: 0 12px 0 0; }
thead th:nth-child(n + 3) { width: 29%; }
thead button { display: inline-flex; align-items: center; gap: 6px; padding: 0; border-radius: 4px; background: none; color: inherit; font-weight: 700; text-align: left; }
thead button:hover { background: none; color: var(--text); }
.title strong { display: inline; color: var(--text); font-size: 13px; }
.title small, .label small { color: var(--muted); font-size: 11px; font-weight: 400; }
th.main .title strong, th.alt .title strong { font-size: 17px; }
/* The two variants are two different columns: each has its own colour, edge and tint from the title down. */
.main { --column: var(--accent); }
.alt { --column: var(--gold); }
:is(thead th, td):is(.main, .alt) { border-left: 6px solid var(--well); background: color-mix(in srgb, var(--column) 9%, var(--card)); }
thead th:is(.main, .alt) { border-top: 3px solid var(--column); }
th.main .title strong, .main .label strong { color: var(--column); }
th.alt .title strong, .alt .label strong { color: var(--column); }
tbody tr:hover > td:is(.main, .alt) { background: color-mix(in srgb, var(--column) 16%, var(--card)); }
.label { display: none; }
tbody tr:last-child > td:last-child { border-radius: 0 0 15px; }
.name { display: table-cell; font-weight: 700; }
.name .sheet-icon { float: left; margin-right: 10px; border-radius: 8px; }
.name span { display: block; overflow: hidden; line-height: 1.3; }
.name small { display: block; color: var(--muted); font-size: 11px; font-weight: 400; }
.pill { display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px; border-radius: 8px; background: color-mix(in srgb, currentcolor 14%, transparent); font-size: 12px; font-weight: 700; white-space: nowrap; }
.hot { color: #ff9d6b; }
.good { color: var(--gain); }
.junk { color: var(--muted); }
.cell { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.offer { display: inline-flex; align-items: center; gap: 10px; }
.offer > b { min-width: 3.2em; color: var(--gold); font-size: 17px; font-variant-numeric: tabular-nums; text-align: right; }
.price { display: inline-flex; align-items: center; gap: 3px; color: var(--muted); font-size: 12px; white-space: nowrap; }
.none { color: var(--muted); font-size: 12px; opacity: .7; }
a { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; color: var(--text); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; }
.mobile-sort { display: none; }
/* On a phone a row becomes a small block, and every price carries the title of its column. */
@container (max-width: 760px) {
  table, tbody { display: block; }
  .mobile-sort { display: grid; gap: 6px; margin: 0 0 12px; font-size: 13px; color: var(--muted); }
  .mobile-sort label { font-weight: 600; }
  .mobile-sort select { box-sizing: border-box; min-height: 44px; min-width: 0; max-width: 100%; padding: 8px 12px; border: 1px solid var(--stroke); border-radius: 10px; background: var(--panel-raised); color: var(--text); font: inherit; }
  thead { display: none; }
  tbody tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; padding: 10px 12px; border-bottom: 1px solid var(--stroke); }
  tbody tr:last-child { border-bottom: 0; }
  tbody tr > * { padding: 0; border: 0; }
  tbody tr:hover > * { background: none; }
  .name { display: block; }
  .demand { align-self: center; justify-self: end; }
  td:is(.main, .alt) { padding: 6px 10px; border: 0; border-top: 3px solid var(--column); border-radius: 0 0 10px 10px; }
  .label { display: block; }
  .label strong { font-size: 14px; }
  .label small { display: block; }
  .cell { flex-direction: column; align-items: flex-start; gap: 0; }
  .offer { flex-wrap: wrap; gap: 0 8px; }
  .offer > b { min-width: 0; }
  a { margin-left: 0; min-width: 44px; min-height: 44px; width: 100%; padding: 0; }
}
@media (max-width: 800px) { .gem-page { grid-area: 2 / 1; } }
</style>
