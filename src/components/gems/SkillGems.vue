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
      <table>
        <thead>
          <tr>
            <th scope="col">Камень</th>
            <th v-for="variant in gemVariants" :key="variant.key" scope="col">{{ variant.level }} уровень, {{ variant.quality }}% качества</th>
          </tr>
        </thead>
        <tbody v-for="group in groups" :key="group.title">
          <tr class="group">
            <th colspan="3" scope="colgroup" :class="group.tone"><component :is="group.icon" :size="16" aria-hidden="true" />{{ group.title }} <small>{{ group.range }}</small></th>
          </tr>
          <tr v-for="row in group.rows" :key="row.name" class="gem" :class="{ first: row === rows[0] }">
            <th scope="row"><ModTerm :en="row.name" :ru="row.ru" /></th>
            <td v-for="variant in gemVariants" :key="variant.key">
              <div class="cell">
                <template v-if="row[variant.key]">
                  <span class="offer" :title="`Лотов на трейде: ${row[variant.key]!.count}`">
                    <b>×{{ roundShort(gemTimes(row[variant.key]!, kind)).toLocaleString('ru') }}</b>
                    <span class="price">≈ <Money :unit="price(row[variant.key]!).unit" label>{{ price(row[variant.key]!).amount }}</Money></span>
                  </span>
                </template>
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
import { ArrowLeft, Flame, ThumbsUp, Trash2 } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';

import { approximatePrice, roundShort } from '../../studio/guides/approximate-price.ts';
import { gemBase, gemDate, gemLiked, gemSellers, gemTimes, gemTrade, gemVariants, gemWanted, topGems } from '../../studio/guides/gem-prices.ts';
import type { GemKind, GemPrice, GemRow } from '../../studio/guides/gem-prices.ts';
import ModTerm from '../shared/ModTerm.vue';
import Money from '../shared/Money.vue';
import TradeMark from '../shared/TradeMark.vue';

const emit = defineEmits<{ back: [] }>();
// The address names the tab: /kamni-umeniy or /kamni-umeniy/spirit.
const view = defineModel<string>({ required: true });
const spirit = computed(() => view.value === 'spirit');
const kind = computed<GemKind>(() => spirit.value ? 'spirit' : 'skill');
const rows = computed(() => topGems(kind.value));
const price = (offer: GemPrice) => approximatePrice(gemTimes(offer, kind.value), base.value[kind.value], base.value.chaos);
const main = (row: GemRow) => gemTimes(row.main!, kind.value);
const groups = computed(() => [
  { title: 'Все хотят', range: `от ×${gemWanted}`, icon: Flame, tone: 'hot', rows: rows.value.filter(row => main(row) >= gemWanted) },
  { title: 'Хорошо берут', range: `×${gemLiked}–${gemWanted}`, icon: ThumbsUp, tone: 'good', rows: rows.value.filter(row => main(row) >= gemLiked && main(row) < gemWanted) },
  { title: 'Мусор', range: `меньше ×${gemLiked}`, icon: Trash2, tone: 'junk', rows: rows.value.filter(row => main(row) < gemLiked) },
].filter(group => group.rows.length > 0));

// The site refreshes market.json itself. The stored base prices stand in until it loads.
const base = ref({ skill: gemBase.skill.divines, spirit: gemBase.spirit.divines, chaos: gemBase.chaos });
onMounted(async () => {
  try {
    const response = await fetch(import.meta.env.BASE_URL + 'market.json', { cache: 'no-cache' });
    if (!response.ok) return;

    const { quotes } = await response.json() as { quotes: { name: string, divines: number, gemLevel?: number }[] };
    const price = (name: string, level?: number) => quotes.find(quote => quote.name === name && quote.gemLevel === level && quote.divines > 0)?.divines;
    const chaos = price('Chaos Orb');
    base.value = {
      skill: price(gemBase.skill.name, 20) ?? base.value.skill,
      spirit: price(gemBase.spirit.name, 20) ?? base.value.spirit,
      chaos: chaos ? 1 / chaos : base.value.chaos,
    };
  } catch {
    // Without the file the stored prices stay.
  }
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
table { width: 100%; max-width: 900px; border-collapse: separate; border-spacing: 0 4px; }
th, td { padding: 8px 14px; text-align: left; vertical-align: middle; }
thead th { position: sticky; z-index: 1; top: 0; border-bottom: 1px solid var(--stroke); background: var(--well); font-size: 13px; line-height: 1.35; }
thead th:not(:first-child) { width: 34%; }
.group th { padding: 14px 0 2px; font-size: 14px; }
.group svg { margin-right: 8px; vertical-align: -3px; }
.group small { margin-left: 6px; color: var(--muted); font-size: 12px; font-weight: 400; }
.hot { color: #ff9d6b; }
.good { color: var(--gain); }
.junk { color: var(--muted); }
.gem > * { background: var(--card); }
.gem.first > * { background: var(--accent-wash); }
.gem > :first-child { border-radius: 14px 0 0 14px; }
.gem > :last-child { border-radius: 0 14px 14px 0; }
.cell { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 10px; }
.offer { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; }
.offer > b { color: var(--gold); font-size: 20px; font-variant-numeric: tabular-nums; }
.price { display: inline-flex; align-items: center; gap: 3px; color: var(--muted); font-size: 12px; white-space: nowrap; }
.none { color: var(--muted); font-size: 12px; opacity: .7; }
a { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; color: var(--text); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; }
@container (max-width: 560px) {
  th, td { padding: 8px 6px; }
  .gem th { font-size: 13px; }
  .cell { flex-direction: column; align-items: flex-start; }
  a { margin-left: 0; padding: 4px 0; }
}
@media (max-width: 800px) { .gem-page { grid-area: 2 / 1; } }
</style>
