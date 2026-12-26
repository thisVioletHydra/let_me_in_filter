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

      <div class="stats">
        <StatCard v-for="(best, index) in leaders" :key="best.variant.key" :title="'Дороже всех · ' + best.variant.label" :hero="index === 0" tone="gold" :href="gemTrade(best.row.name, best.variant)">
          <Money unit="Divine" label>{{ best.price.amount }}</Money>
          <template #hint>{{ best.row.name }} · лотов {{ best.price.count }}</template>
          <template #icon><Trophy :size="22" /></template>
        </StatCard>
        <StatCard title="Цены выставления" tone="violet">
          {{ gemDate.slice(0, 5) }}
          <template #hint>не продажи · от {{ gemSellers }} продавцов</template>
          <template #icon><CalendarDays :size="22" /></template>
        </StatCard>
      </div>

      <div class="panel">
        <div class="columns" aria-hidden="true">
          <span>5 гнёзд</span>
          <span v-for="variant in gemVariants" :key="variant.key">{{ variant.label }}</span>
        </div>
        <ol>
          <li v-for="(row, index) in rows" :key="row.name">
            <div class="gem">
              <span class="chip" :class="'hue-' + index % 4"><Gem :size="18" /></span>
              <b><ModTerm :en="row.name" :ru="row.ru" /></b>
            </div>
            <a v-for="variant in gemVariants" :key="variant.key" :href="gemTrade(row.name, variant)" target="_blank" rel="noopener">
              <span class="label">{{ variant.label }}</span>
              <template v-if="row[variant.key]">
                <Money unit="Divine" label>{{ row[variant.key]!.amount }}</Money>
                <small>лотов {{ row[variant.key]!.count }}</small>
                <TradeMark />
                <i class="bar"><i :style="{ width: share(row[variant.key]!.amount) }" /></i>
              </template>
              <template v-else><small class="none">мало лотов</small><TradeMark /></template>
            </a>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, CalendarDays, Gem, Trophy } from 'lucide-vue-next';
import { computed } from 'vue';

import { gemDate, gemSellers, gemTrade, gemVariants, topGems } from '../../studio/guides/gem-prices.ts';
import ModTerm from '../shared/ModTerm.vue';
import Money from '../shared/Money.vue';
import StatCard from '../shared/StatCard.vue';
import TradeMark from '../shared/TradeMark.vue';

const emit = defineEmits<{ back: [] }>();
// The address names the tab: /kamni-umeniy or /kamni-umeniy/spirit.
const view = defineModel<string>({ required: true });
const spirit = computed(() => view.value === 'spirit');
const rows = computed(() => topGems(spirit.value ? 'spirit' : 'skill'));
const leaders = computed(() => gemVariants.flatMap((variant) => {
  const sorted = rows.value.flatMap(row => row[variant.key] ? [{ row, variant, price: row[variant.key]! }] : []);

  return sorted.sort((a, b) => b.price.amount - a.price.amount).slice(0, 1);
}));
// The bar shows a price against the most expensive one on the screen.
const top = computed(() => Math.max(...leaders.value.map(best => best.price.amount)));
const share = (amount: number) => Math.max(3, amount / top.value * 100) + '%';
</script>

<style scoped>
.gem-page { --card-hover:var(--panel-raised); grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1180px; margin: 0 auto; padding: 24px clamp(16px, 4cqw, 48px) 64px; }
.page-head { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
h1 { margin: 0; font-size: 26px; letter-spacing: -.5px; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; border-radius: 12px; background: var(--card); }
button:hover { background: var(--card-hover); }
button[aria-pressed=true] { background: var(--accent-solid); color: white; }
#app .page-head { margin-bottom: 22px; }
.kinds { display: flex; gap: 4px; margin-right: auto; padding: 4px; border: 1px solid var(--stroke); border-radius: 16px; background: var(--card); }
.kinds button { padding: 7px 16px; font-weight: 600; }
.kinds button:not([aria-pressed=true]) { background: transparent; }
.back { display: grid; place-items: center; width: 44px; height: 44px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-bottom: 16px; }
.panel { padding: 8px 20px 12px; border: 1px solid var(--stroke); border-radius: 22px; background: var(--card); box-shadow: var(--shadow); }
.columns, li { display: grid; grid-template-columns: minmax(0, 1fr) repeat(2, minmax(0, 280px)); align-items: center; gap: 24px; }
.columns { padding: 10px 0; font-size: 12px; font-weight: 700; color: var(--quiet); }
ol { margin: 0; padding: 0; list-style: none; }
li { padding: 11px 0; border-top: 1px solid var(--stroke); }
.gem { display: flex; align-items: center; gap: 14px; min-width: 0; }
.chip { display: grid; flex: none; place-items: center; width: 38px; height: 38px; border-radius: 12px; }
.hue-0 { background: #9d8fff26; color: var(--accent); }
.hue-1 { background: #4fd99f26; color: var(--gain); }
.hue-2 { background: #ffc25c26; color: var(--gold); }
.hue-3 { background: #5aa9ff26; color: var(--accent); }
li a { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 2px 10px; color: var(--text); text-decoration: none; }
li a :deep(.catalog-price) { font-size: 18px; font-weight: 700; }
li a small { color: var(--muted); }
.label { display: none; color: var(--accent); font-weight: 700; }
.none { grid-column: 1 / 3; }
.bar { grid-column: 1 / -1; height: 5px; border-radius: 99px; background: var(--panel-raised); }
.bar i { display: block; height: 100%; border-radius: 99px; background: var(--accent); }
@container (max-width: 700px) {
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .stats > :first-child { grid-column: 1 / -1; }
  .panel { padding: 4px 14px 8px; }
  .columns { display: none; }
  li { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  li a { grid-template-columns: 40px 1fr auto auto; }
  .none { grid-column: 2 / 4; }
  .label { display: block; }
  .bar { display: none; }
}
@media (max-width: 800px) { .gem-page { grid-area: 2 / 1; } }
</style>
