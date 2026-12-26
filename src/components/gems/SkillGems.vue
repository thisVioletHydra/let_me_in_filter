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

      <p class="note">5 гнёзд · цены выставления на {{ gemDate }}, не продажи · цена есть, только если рядом с ней лоты минимум {{ gemSellers }} продавцов · порядок по 21/20</p>
      <ol>
        <li v-for="row in rows" :key="row.name">
          <b><ModTerm :en="row.name" :ru="row.ru" /></b>
          <a v-for="variant in gemVariants" :key="variant.key" :href="gemTrade(row.name, variant)" target="_blank" rel="noopener">
            <span>{{ variant.label }}</span>
            <template v-if="row[variant.key]">
              <Money unit="Divine" label>{{ row[variant.key]!.amount }}</Money>
              <small>лотов {{ row[variant.key]!.count }}</small>
            </template>
            <small v-else class="none">мало лотов</small>
            <TradeMark />
          </a>
        </li>
      </ol>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
import { computed } from 'vue';

import { gemDate, gemSellers, gemTrade, gemVariants, topGems } from '../../studio/guides/gem-prices.ts';
import ModTerm from '../shared/ModTerm.vue';
import Money from '../shared/Money.vue';
import TradeMark from '../shared/TradeMark.vue';

const emit = defineEmits<{ back: [] }>();
// The address names the tab: /kamni-umeniy or /kamni-umeniy/spirit.
const view = defineModel<string>({ required: true });
const spirit = computed(() => view.value === 'spirit');
const rows = computed(() => topGems(spirit.value ? 'spirit' : 'skill'));
</script>

<style scoped>
.gem-page { --card:#1b2438; --card-hover:#26314b; grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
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
.note { margin: 0 0 14px; color: var(--muted); font-size: 12px; }
ol { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: minmax(0, 1fr) repeat(2, minmax(0, 260px)); align-items: center; gap: 12px; padding: 12px 18px; border-radius: 20px; background: var(--card); }
a { display: grid; grid-template-columns: 38px 90px 1fr auto; align-items: center; gap: 8px; color: var(--text); text-decoration: none; }
a span { color: var(--accent); font-weight: 700; }
a small { color: var(--muted); }
a .none { grid-column: 2 / 4; }
@container (max-width: 700px) { li { grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px; } }
@media (max-width: 800px) { .gem-page { grid-area: 2 / 1; } }
</style>
