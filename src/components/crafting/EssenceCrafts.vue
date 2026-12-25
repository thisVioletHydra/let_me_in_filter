<template>
  <section class="direct">
    <details>
      <summary>Требования к основе</summary>
      <p>Нужен опознанный магический предмет без осквернения и отражения. Убедись, что добавляемого свойства ещё нет. Сущность сохранит исходные свойства.</p>
    </details>
    <CraftTargets v-if="target" :active="target" :league="league" :language="language" :snapshot="snapshot" :sprite-for="spriteFor" @copy="emit('copy', $event)" />
    <template v-else>
    <small v-if="snapshot">Instant Buyout · {{ craftPriced }} · первые три цены в Chaos. Разница по минимальным ценам учитывает стоимость основы и сущности. Продажи не подтверждены.</small>
    <article v-for="row in essenceCrafts.filter(item => item.name === found)" :key="row.name">
      <header>
        <button @click="emit('copy', title(row))">
          <img :src="art(row.name)" draggable="false" alt="">{{ title(row) }} <Copy />
        </button>
        <strong v-if="snapshot" :class="{ skip: row.delta <= 0 }">{{ row.delta > 0 ? 'Разница +' + chaos(row.delta) : 'Разница ' + chaos(row.delta) }}</strong>
      </header>
      <CraftSieve :name="row.name === 'Chiming Staff' ? 'essence-staff' : 'essence-wand'" :language="language" />
      <div class="steps">
        <div>
          <small>01　На синей базе</small>
          <button @click="emit('copy', row.input[language])">{{ row.input[language] }} <Copy /></button>
        </div>
        <div>
          <small>02　Примени один раз <span v-if="snapshot">· ≈ {{ chaos(row.cost) }}</span></small>
          <button @click="emit('copy', local(row.essence, language))" :data-peek="row.essence">
            <img draggable="false" :src="spriteFor(row.essence)" alt="">{{ local(row.essence, language) }} <Copy />
          </button>
        </div>
        <div>
          <small>03　Гарантированно добавится</small>
          <button @click="emit('copy', row.added[language])">{{ row.added[language] }} <Copy /></button>
        </div>
      </div>
      <footer>
        <a v-for="(prices, index) in [row.before, row.after]" :key="index" target="_blank" rel="noopener"
          :href="craftTrade(row.search, league, language, false, index === 1)">
          {{ index ? 'Редкая' : 'Синяя' }} <span v-if="snapshot">{{ prices.join(' / ') }} Chaos · {{ row.counts[index] }} лот.</span> <TradeMark />
        </a>
      </footer>
      <p v-if="snapshot && row.name === 'Siphoning Wand'">В трёх самых дешёвых лотах за 5 Chaos есть дополнительное свойство, которого сущность не даёт. Цена жезла с двумя свойствами неизвестна.</p>
      <p v-else-if="snapshot && row.delta <= 0">Обе цены начинаются с 1 Chaos. Для перепродажи тратить сущность невыгодно.</p>
      <p v-else>При сравнении цен учитывай дополнительные свойства редких предметов.</p>
    </article>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { craftPriced } from '../../data/price-dates.ts';
import { computed } from 'vue';
import { targets } from '../../studio/crafting/targets.ts';
import { Copy } from 'lucide-vue-next';
import { essenceCrafts } from '../../studio/crafting/essences.ts';
import { craftTrade } from '../../studio/crafting/trade.ts';
import { local } from './material-name.ts';

import CraftSieve from './CraftSieve.vue';
import CraftTargets from './CraftTargets.vue';
import TradeMark from '../shared/TradeMark.vue';

const { language, found } = defineProps<{
  found: string
  language: ClientLanguage
  league: string
  snapshot: boolean
  spriteFor: (name: string) => string | undefined
}>();
const target = computed(() => targets.find(item => item.base === found));
const emit = defineEmits<{ copy: [text: string] }>();

function title(row: typeof essenceCrafts[number]) {
  return language === 'EN' ? row.name : row.search.ru;
}

function art(name: string) {
  return import.meta.env.BASE_URL + 'magic-bases/' + name.replaceAll(' ', '_') + '.webp';
}

function chaos(amount: number) {
  return amount.toLocaleString('ru', { maximumFractionDigits: 2 }) + ' Chaos';
}
</script>

<style scoped>
summary { cursor:pointer; color:#a6d2ff }
.direct { margin-top:28px; line-height:1.55; overflow-wrap:anywhere }
p, small { color:#b7c5dd; max-width:85ch }
article { margin:22px 0; padding:clamp(14px, 2vw, 26px); border-radius:18px; background:#1c293e; border:1px solid #34445b }
header, footer, button { display:flex; align-items:center; gap:10px }
header, footer { flex-wrap:wrap; justify-content:space-between }
button, a { color:#d6e7ff; font:inherit; text-align:left; cursor:pointer; border:0; background:none; padding:0 }
header button { font-weight:700; font-size:18px }
img { width:38px; height:42px; object-fit:contain }
svg { width:15px; flex:none; opacity:.65 }
strong { color:#85e5c1 }
.skip { color:#ffcc93 }
.steps { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr)); gap:22px; margin:22px 0 }
.steps button { margin-top:8px }
.steps div:nth-child(2) button { color:#ffdbad }
a { background:#283952; padding:8px 14px; border-radius:20px; font-size:14px; text-decoration:none }
a:hover, button:hover { color:white; text-decoration:underline }
article p { margin:16px 0 0; font-size:14px }
</style>
