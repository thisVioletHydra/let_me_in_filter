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

      <p class="note">Во сколько раз дороже {{ gemBase[kind].name }} 20 уровня · 5 гнёзд · лоты на {{ gemDate }}, не продажи, минимум {{ gemSellers }} продавца</p>
      <div v-for="group in groups" :key="group.title" class="group">
        <h2 :class="group.tone"><component :is="group.icon" :size="16" aria-hidden="true" />{{ group.title }} <small>{{ group.range }}</small></h2>
        <ol>
          <li v-for="row in group.rows" :key="row.name" :class="{ hero: row === rows[0] }">
            <b><ModTerm :en="row.name" :ru="row.ru" /></b>
            <div v-for="variant in gemVariants" :key="variant.key" class="variant">
              <span>{{ variant.label }}</span>
              <HotRate v-if="row[variant.key]" :times="gemTimes(row[variant.key]!, kind)" :base="base[kind]" :chaos="base.chaos" :max="max" />
              <small v-else class="none">мало лотов</small>
              <small class="lots">{{ row[variant.key] ? `лотов ${row[variant.key]!.count}` : '' }}</small>
              <a :href="gemTrade(row.name, variant)" target="_blank" rel="noopener" :aria-label="`Трейд: ${row.name} ${variant.label}`"><TradeMark /></a>
            </div>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, Flame, ThumbsUp, Trash2 } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';

import { gemBase, gemDate, gemLiked, gemSellers, gemTimes, gemTrade, gemVariants, gemWanted, topGems } from '../../studio/guides/gem-prices.ts';
import type { GemKind, GemRow } from '../../studio/guides/gem-prices.ts';
import HotRate from '../shared/HotRate.vue';
import ModTerm from '../shared/ModTerm.vue';
import TradeMark from '../shared/TradeMark.vue';

const emit = defineEmits<{ back: [] }>();
// The address names the tab: /kamni-umeniy or /kamni-umeniy/spirit.
const view = defineModel<string>({ required: true });
const spirit = computed(() => view.value === 'spirit');
const kind = computed<GemKind>(() => spirit.value ? 'spirit' : 'skill');
const rows = computed(() => topGems(kind.value));
const max = computed(() => Math.max(...rows.value.flatMap(row => gemVariants.map(variant => row[variant.key] ? gemTimes(row[variant.key]!, kind.value) : 1))));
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
.gem-page { --hero:#4f46e5; --card:#1b2438; --card-hover:#26314b; grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1240px; margin: 0 auto; padding: 20px clamp(16px, 4cqw, 56px) 64px; }
.page-head { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
h1 { margin: 0; font-size: 22px; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; border-radius: 999px; background: var(--card); }
button:hover { background: var(--card-hover); }
button[aria-pressed=true] { background: var(--accent); color: var(--canvas); }
#app .page-head { margin-bottom: 20px; }
.kinds { display: flex; gap: 4px; margin-right: auto; padding: 4px; border-radius: 999px; background: var(--card); }
.kinds button { padding: 8px 18px; font-weight: 600; }
.kinds button:not([aria-pressed=true]) { background: transparent; }
.back { display: grid; place-items: center; width: 44px; height: 44px; }
.note { margin: 0; color: var(--muted); font-size: 12px; }
.group { margin-top: 14px; }
h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; font-size: 14px; }
h2 small { color: var(--muted); font-size: 12px; font-weight: 400; }
.hot { color: #ff9d6b; }
.good { color: var(--gain); }
.junk { color: var(--muted); }
ol { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: minmax(0, 1fr) repeat(2, minmax(0, 290px)); align-items: center; gap: 20px; padding: 10px 18px; border-radius: 20px; background: var(--card); }
.variant { display: grid; grid-template-columns: 44px 96px minmax(0, 1fr) auto; align-items: center; gap: 10px; }
.variant > span { color: var(--accent); font-weight: 700; }
.variant small { color: var(--muted); font-size: 12px; }
.variant .none { justify-self: end; }
.variant a { display: inline-flex; padding: 6px; }
li.hero { background: var(--hero); }
.hero :is(.variant small, .variant > span, :deep(.approximate)) { color: #e9e5ff; }
.hero :deep(.bar) { background: #ffffff2e; }
.hero :deep(.bar i) { background: white; }
@container (max-width: 700px) { li { grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px; } }
@media (max-width: 800px) { .gem-page { grid-area: 2 / 1; } }
</style>
