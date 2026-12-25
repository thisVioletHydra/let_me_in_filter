<template>
  <section class="cycle">
    <ClientToggle v-model:client="client" title="Под этот маршрут" />
    <div class="flow">
      <span><MapPinned /><ItemText :text="plan.flow[0]" /></span><ChevronRight />
      <span><img :src="base + icon + '.webp'" draggable="false" alt=""><ItemText :text="plan.flow[1]" /></span><ChevronRight />
      <span><Trophy /><ItemText :text="plan.flow[2]" /></span>
    </div>
    <div>
      <div class="group">
        <div class="row"><h4><ListChecks />Перед запуском</h4><ItemText :text="localize(plan.check)" /></div>
        <details>
          <summary><Copy />Названия в игре <small>{{ client }}</small></summary>
          <CopyTerm v-for="term in plan.terms" :key="term.EN" :label="client === 'EN' ? term.RU : term.EN" :text="term[client]" />
        </details>
        <details v-if="usesTablet">
          <summary><Layers />Куда поставить плитку</summary>
          <p><ItemText text="В убежище открой устройство карт и выбери узел Атласа. Положи путевой камень в большую ячейку, плитку — в свободную малую. Если ячейки закрыты, камень с шестью свойствами откроет три. Проверь итоговые свойства перед запуском." /></p>
        </details>
      </div>
      <h3 v-if="trade.length || plan.modifier">Купить под этот маршрут · {{ league }}</h3>
      <div v-if="trade.length || plan.modifier" class="group">
        <div v-for="item in trade" :key="item.label ?? item.EN" class="row">
          <h4><ShoppingBag /><ItemText :text="item.label ?? purpose(item.EN)" /></h4>
          <div>
            <a class="buy" :data-peek="item.EN" :href="search(item, item.stats)" target="_blank" rel="noopener">
              <img v-if="spriteFor(item.EN)" :src="spriteFor(item.EN)" draggable="false" alt="">
              <Package v-else />{{ item[client] }}<TradeMark />
            </a>
            <small v-if="isTrial(item.EN)">Уровень зоны от 75 · проверь число испытаний в объявлении</small>
          </div>
        </div>
        <div v-if="plan.modifier" class="row">
          <h4><Layers />Свойство плитки</h4>
          <div>
            <a class="buy" :href="search(tablet, [plan.modifier.id], true)" target="_blank" rel="noopener"><Layers />Найти со свойством<TradeMark /></a>
            <small><ModTerm :en="plan.modifier.EN" :ru="plan.modifier.RU" /></small>
          </div>
        </div>
        <details>
          <summary><Copy />Скопировать для поиска <small>{{ client }}</small></summary>
          <p>На сайте торговли выбери язык {{ client }}. Название вставь в поле предмета. Для свойства используй поиск по фильтрам характеристик.</p>
          <CopyTerm v-for="term in trade" :key="term.label ?? term.EN" :label="term.label ?? purpose(term.EN)" :text="term[client]" />
          <CopyTerm v-if="plan.modifier" label="Свойство плитки" :text="plan.modifier[client]" />
        </details>
      </div>
      <h3>Настройка маршрута</h3>
      <div class="group">
        <div class="row"><h4><Lightbulb /><ItemText :text="localize(plan.note.heading)" /></h4><ItemText :text="localize(plan.note.text)" /></div>
        <details v-if="plan.passives.length">
          <summary><Network />Пассивки Атласа <small>{{ client }}</small></summary>
          <p><ItemText text="Открой дерево Атласа и вставляй по одному названию в строку поиска." /></p>
          <CopyTerm v-for="node in plan.passives" :key="node.EN" label="Узел Атласа" :text="node[client]" />
        </details>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type strategies from '../../data/farm-strategies.json';

import { ChevronRight, Copy, Layers, Lightbulb, ListChecks, MapPinned, Network, Package, ShoppingBag, Trophy } from 'lucide-vue-next';
import { computed } from 'vue';

import ItemText from '../shared/ItemText.vue';
import ModTerm from '../shared/ModTerm.vue';
import CopyTerm from './CopyTerm.vue';
import ClientToggle from './ClientToggle.vue';
import TradeMark from '../shared/TradeMark.vue';

type Guide = (typeof strategies)[number]['guides'][number];
type Plan = Extract<Guide, { preparation: unknown }>['preparation'];
type Purchase = { EN: string, RU: string, label?: string, stats?: string[] };

const { plan, league = 'Conquerors of Wraeclast', mechanic, skip } = defineProps<{
  plan: Plan,
  localize: (text: string) => string,
  league?: string,
  mechanic: string,
  skip: string[],
  icon: string,
  spriteFor: (name: string) => string | undefined,
}>();
const client = defineModel<'EN' | 'RU'>('client', { required: true });
const base = import.meta.env.BASE_URL + 'farm-guides/';
const tablet = computed(() => plan.trade.find(item => item.EN.endsWith(' Tablet')));
const usesTablet = computed(() => Boolean(tablet.value || plan.modifier));

function isTrial(name: string): boolean {
  return name === 'Djinn Barya' || name === 'Inscribed Ultimatum';
}

const labels = new Map([
  ['Ancient Crisis Fragment', 'Железная цитадель'],
  ['Faded Crisis Fragment', 'Медная цитадель'],
  ['Weathered Crisis Fragment', 'Каменная цитадель'],
  ['Waystone (Tier 15)', 'Пример камня · по желанию'],
  ['Fracturing Orb', 'Оценить добычу'],
  ['Liquid Verisium', 'Проверить цену'],
  ['Vaal Orb', 'Для осквернения'],
  ['Orb of Alchemy', 'Для белого ларца'],
  ['Sacred Bloom', 'Если есть в продаже'],
]);

function purpose(name: string): string {
  if (mechanic === 'wild' && name === 'Ritual Tablet') return 'Только для ритуалов';

  if (name.endsWith(' Tablet')) return 'Добавить встречу';

  if (name.endsWith(' Fate')) return 'Для Владыки испытаний';

  return labels.get(name) ?? (tablet.value ? 'Для следующего этапа' : 'Предмет входа');
}

// What the league row or the steps already sell is not offered twice.
const trade = computed((): Purchase[] => plan.trade.filter(item => !skip.includes(item.EN)));

function search(item?: Purchase, stats: string[] = [], anyTablet = false): string {
  const isTablet = anyTablet || item?.EN.endsWith(' Tablet');
  const typeFilters = {
    ...(anyTablet ? { category: { option: 'map.tablet' } } : {}),
    ...(isTablet ? { rarity: { option: 'nonunique' } } : {}),
  };
  const filters = {
    type_filters: isTablet ? { filters: typeFilters } : undefined,
    misc_filters: item && isTrial(item.EN) ? { filters: { area_level: { min: 75 } } } : undefined,
  };
  const query = {
    status: { option: 'securable' },
    type: item?.[client.value],
    stats: [{ type: 'and', filters: stats.map(id => ({ id })) }],
    filters,
  };
  const host = client.value === 'EN' ? 'www' : 'ru';

  return 'https://' + host + '.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
</script>

<style scoped src="./planner.css"></style>
<style scoped>
.flow img { width:66px; height:46px; object-fit:contain; border-radius:10px; box-shadow:0 0 0 1px #ffffff1c }
.flow > span { min-width:0; padding:0 3px; font-size:clamp(13px,1.5cqw,16px) }
.flow > span > svg { height:36px }
.buy { max-width:100%; text-align:left }
.buy svg { flex:none }
</style>
