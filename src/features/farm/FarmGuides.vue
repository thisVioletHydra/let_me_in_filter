<template>
  <section class="farm-guides" ref="view">
    <div class="inner page-body" :class="{ reading: mechanic }">
      <header class="page-head">
        <div><h1>{{ mechanic?.name ?? 'Стратегии фарма' }}</h1>
          <span v-if="mechanic" class="status" :class="mechanic.verdict.value">{{ verdictLabel[mechanic.verdict.value] }}</span>
          <details v-if="mechanic" class="status-note"><summary>Состояние механики и источники</summary><strong><ItemText :text="mechanic.verdict.note" /></strong> <ItemText :text="mechanic.status.note" /> <span class="sources"><small>Источники:</small> <a v-for="src in mechanic.status.sources" :key="src.url" :href="src.url" target="_blank" rel="noopener">{{ src.title }}</a></span></details></div>
        <button class="back" @click="back">← {{ guide ? 'К маршрутам' : mechanic ? 'Все механики' : 'Все предметы' }}</button>
      </header>
      <template v-if="!mechanic">
        <div class="tools">
          <span>{{ strategies.length }} механик · {{ count }} маршрутов</span>
          <select aria-label="Порядок механик" v-model="order">
            <option value="default">По умолчанию</option><option v-if="hasMeasuredIncome" value="income">По замеру DIV/час</option><option value="budget">Сначала дешёвые</option><option value="difficulty">Сначала простые</option>
          </select>
        </div>
        <FarmMethod />
        <div class="gallery">
          <button v-for="m in sorted" :key="m.id" class="tile" :style="{ '--tone': m.color }" @click="route = m.id">
            <img class="scene" :class="{ icon: icons.has(m.art), soft: m.id === 'rune' || m.id === 'trial' }" :src="art(m.art)" alt="" draggable="false">
            <img v-if="m.actor !== false" class="actor" :class="popping.has(m.id) ? ['pop', m.id] : [m.id, { icon: icons.has(m.id) }]" :src="art(front.get(m.id) ?? m.id)" alt="" draggable="false">
            <img v-if="m.id === 'vaal'" class="actor vaal crown" :src="art('pop/vaal-crown')" alt="" draggable="false">
            <span class="info">
              <ResearchRing class="corner" :research="best(m)" />
              <span class="count">{{ m.guides.length }} {{ m.guides.length === 1 ? 'маршрут' : m.guides.length < 5 ? 'маршрута' : 'маршрутов' }} <ChevronRight :size="14" /></span>
              <strong>{{ m.name }}</strong>
              <span class="about"><ItemText :text="m.about" passive /></span>
              <span class="income" :class="incomeTone(m.guides[0])" :title="incomeOf(m.guides[0])?.note"><IncomeText :text="incomeOf(m.guides[0])?.text" :icon="spriteFor('Divine Orb')" /></span>
              <span class="status" :class="m.verdict.value" :title="m.verdict.note">{{ verdictLabel[m.verdict.value] }}</span>
              <FarmRating :difficulty="m.guides[0].difficulty" :budget="m.guides[0].budget" />
            </span>
          </button>
        </div>
        <p>Шкалы показывают сложность и вложения для первого маршрута каждой механики. 1 — минимум, 5 — максимум.</p>
        <FarmNotes @open="route = $event" />
        <TabletFarm />
      </template>
      <div v-else class="reader" :style="{ '--tone': mechanic.color }">
        <div class="hero-wrap">
        <div class="hero" :class="{ overview: !guide }">
          <img :class="{ icon: icons.has(mechanic.art) }" :src="art(mechanic.art)" alt="" draggable="false">
          <div><small v-if="guide">{{ 'МАРШРУТ · ' + routeNumber }}</small>
            <h2>{{ guide?.title ?? 'Как проходит механика' }}</h2>
            <button v-if="!guide" class="jump-routes" type="button" @click="jumpToRoutes">К маршрутам <ArrowDown :size="15" aria-hidden="true" /></button>
            <template v-if="guide">
              <ItemText :text="guide.goal" v-bind="links" />
              <p class="income-line">
                <span class="income" :class="incomeTone(guide)"><IncomeText :text="incomeOf(guide)?.text" :icon="spriteFor('Divine Orb')" /></span>
                <a v-if="incomeOf(guide)" :href="incomeOf(guide)?.url" target="_blank" rel="noopener">{{ incomeOf(guide)?.note }} · {{ incomeOf(guide)?.date }} ↗</a>
              </p>
              <FarmRating :difficulty="guide.difficulty" :budget="guide.budget" />
            </template>
          </div>
        </div>
        <MasterCard v-if="guide" :key="route" :setups="[guide.master]" />
        </div>
        <ResearchRing v-if="guide" :key="'research' + route" details :research="researchOf(mechanic.id + '/' + guide.title)" />
        <template v-if="!guide">
          <MechanicHowTo :id="mechanic.id" />
          <h2 ref="routesTitle" class="routes-title" tabindex="-1">Маршруты фарма</h2>
          <details class="sustain">
            <summary><Repeat :size="18" />Как сустейнить</summary>
            <CrystalPlanner v-if="mechanic.id === 'vaal'" part="sustain" :league="market?.league" />
            <template v-else-if="sustain">
              <p><ItemText :text="sustain.text" /></p>
              <TradeButtons v-if="sustain.buy.length" :buy="sustain.buy" :league="market?.league" />
            </template>
          </details>
          <button class="choice" v-for="(option,i) in mechanic.guides" :key="option.title" @click="route = mechanic.id + '/' + guideId(option, i)">
            <img :src="art(thumbnails.get(option.plan) ?? front.get(mechanic.id) ?? mechanic.id)" alt="" draggable="false">
            <span><strong><ItemText :text="option.title" passive /></strong><ItemText :text="option.goal" passive /><span class="income" :class="incomeTone(option)"><IncomeText :text="incomeOf(option)?.text" :icon="spriteFor('Divine Orb')" /></span></span>
            <ResearchRing :research="researchOf(mechanic.id + '/' + option.title)" /><FarmRating :difficulty="option.difficulty" :budget="option.budget" /><ChevronRight />
          </button>
          <TempleCombos v-if="mechanic.id === 'vaal'" />
          <AuthorRuns :mechanic="mechanic.id" />
        </template>
        <template v-else>
          <ConquerGuide v-if="mechanic.id === 'conquer'" :sprite-for="spriteFor" :league="market?.league" />
          <template v-else>
          <div v-if="guide.tablets !== null" class="builds" :key="'builds' + route">
            <SwitchGrid title="Атлас: переключаемые ноды" tree="atlas" :picks="picks" />
            <div>
              <SwitchGrid v-if="leagueTrees.has(mechanic.id)" :title="mechanic.name + ': переключаемые ноды'" :tree="leagueTrees.get(mechanic.id) ?? ''" :picks="picks" />
              <TabletSlots :tablets="guide.tablets" :sprite-for="spriteFor" :league="market?.league" />
            </div>
          </div>
          <AtlasNodes v-if="'nodes' in guide && guide.nodes?.length" :key="route" :nodes="guide.nodes" />
          <CrystalPlanner v-if="mechanic.id === 'vaal'" part="run" :rush="guide.plan === 'rush'" :league="market?.league" />
          <FarmCycle v-else-if="preparation" :key="route" :skip="covered"
            :plan="preparation" :mechanic="mechanic.id" :league="market?.league" :sprite-for="spriteFor" />
          <div v-if="!preparation" class="strategy-summary">
            <span aria-hidden="true">!</span>
            <div><strong>Суть стратегии</strong><p>{{ guide.summary }}</p></div>
          </div>
          <template v-if="guide">
            <TemplePlan v-if="guide.plan" :key="guide.plan" :plan="guide.plan" />
            <h2>Порядок действий</h2>
            <ol><StepCard v-for="(step,i) in guide.steps" :key="i" :number="i+1" :step="step" :league="market?.league" /></ol>
            <Callout v-if="preparation" title="Следующий запуск" :text="preparation.repeat" variant="info" />
            <div class="duo">
              <ListCard title="Кому подходит" variant="good" :items="[guide.fit]" v-bind="links" />
              <ListCard title="Что помешает" variant="bad" :items="[guide.avoid]" v-bind="links" />
            </div>
            <RunBudget :key="route" :example="guide.example" :cost="guide.cost" :rates="rates" :market="market" v-bind="links" />
            <div class="duo">
              <Callout title="Подвох" :text="guide.trap" variant="warn" v-bind="links" />
              <Callout title="Совет" :text="guide.tip" variant="info" v-bind="links" />
            </div>
          </template>
          </template>
          <footer>
            <a href="https://poe2db.tw/us/atlas-skill-tree/" target="_blank" rel="noopener">Атлас 1.0 ↗</a>
            <a v-if="mechanic.id !== 'vaal'" href="https://poe2db.tw/us/Tablet" target="_blank" rel="noopener">Скрижали ↗</a>
            <a v-if="mechanic.id === 'delirium'" href="https://poe2db.tw/us/Version_1.0.0" target="_blank" rel="noopener">Изменения 1.0 ↗</a>
            <a :href="'https://poe2db.tw/us/' + mechanic.db" target="_blank" rel="noopener">PoE2DB · механика ↗</a>
            <a v-if="guide.db" :href="'https://poe2db.tw/us/' + guide.db" target="_blank" rel="noopener">PoE2DB · детали ↗</a>
            <a :href="'https://www.poe2wiki.net/wiki/' + (guide.wiki || mechanic.wiki)" target="_blank" rel="noopener">PoE2 Wiki ↗</a>
          </footer>
        </template>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import type { ExchangeRates } from '#market/economy.ts';
import type { Market } from '#market/snapshot.ts';

import { ArrowDown, ChevronRight, Repeat } from 'lucide-vue-next';
import { english } from '#i18n/locale.ts';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { computed, ref, useTemplateRef, watch } from 'vue';
import { researchOf } from './research.ts';

import strategies from './data/farm-strategies.json';
import farmPhrases from '#i18n/farm.json';
import Callout from './Callout.vue';
import CrystalPlanner from './CrystalPlanner.vue';
import FarmCycle from './FarmCycle.vue';
import FarmRating from './FarmRating.vue';
import FarmMethod from './FarmMethod.vue';
import FarmNotes from './FarmNotes.vue';
import MechanicHowTo from './MechanicHowTo.vue';
import AtlasNodes from './AtlasNodes.vue';
import AuthorRuns from './AuthorRuns.vue';
import ConquerGuide from './ConquerGuide.vue';
import IncomeText from './IncomeText.vue';
import MasterCard from './MasterCard.vue';
import ResearchRing from './ResearchRing.vue';
import ItemText from '#shared/components/ItemText.vue';
import ListCard from './ListCard.vue';
import RunBudget from './RunBudget.vue';
import StepCard from './StepCard.vue';
import SwitchGrid from './SwitchGrid.vue';
import TabletFarm from './TabletFarm.vue';
import TabletSlots from './TabletSlots.vue';
import TempleCombos from './TempleCombos.vue';
import TradeButtons from './TradeButtons.vue';
import TemplePlan from './TemplePlan.vue';

if (english) registerPhrases(farmPhrases);

const props = defineProps<{
  known: Set<string>,
  spriteFor: (name: string) => string | undefined,
  market?: Market,
  rates?: ExchangeRates,
}>();
const emit = defineEmits<{ back: [], open: [name: string] }>();
const route = defineModel<string>({ required: true });
const view = useTemplateRef('view');
const routesTitle = useTemplateRef('routesTitle');

function jumpToRoutes(): void {
  routesTitle.value?.focus({ preventScroll: true });
  routesTitle.value?.scrollIntoView({ block: 'start' });
}
const order = ref<'default' | 'difficulty' | 'budget' | 'income'>('default');
const count = strategies.reduce((total, m) => total + m.guides.length, 0);
const hasMeasuredIncome = strategies.some(mechanic => mechanic.guides.some(guide => incomeOf(guide) !== undefined));
const verdictLabel: Record<string, string> = { works: 'Доход измерен', disputed: 'Нужен замер', fake: 'Опровергнуто' };
const front = new Map(Object.entries({
  expedition: 'pop/expedition',
  ritual: 'king',
  conquer: 'pop/conquer',
  rune: 'pop/rune',
  abyss: 'pop/abyss',
  wild: 'pop/wild',
  chaos: 'pop/chaos',
  trial: 'pop/trial',
  corruption: 'pop/corruption',
  essence: 'pop/essence-druse',
  box: 'pop/box',
  circle: 'pop/circle',
  shrine: 'pop/shrine',
  wisp: 'pop/wisp',
  rogue: 'pop/rogue-archer',
}));
// Figures on a transparent background stick out above their gallery card.
const popping = new Set(['corruption', 'essence', 'box', 'circle', 'wisp', 'rogue', 'abyss', 'wild', 'expedition', 'ritual', 'breach', 'conquer', 'rune', 'chaos', 'trial', 'shrine']);
// Small pictures: shown whole at their own size instead of being stretched like scene art.
const icons = new Set(['breach', 'delirium']);
const thumbnails = new Map(Object.entries({ craft: 'corruption_chamber', rush: 'cinematic', rooms: 'armoury' }));
const mechanic = computed(() => strategies.find(m => m.id === route.value.split('/')[0]));
// The tile of a league shows its best researched route.
function best(league: (typeof strategies)[number]) {
  return league.guides.map(item => researchOf(league.id + '/' + item.title)).reduce((top, item) => item.level > top.level ? item : top);
}

function guideId(item: { title: string, routeId?: number }, index: number) {
  return item.routeId ?? index + 1;
}

const routeNumber = computed(() => {
  const id = Number(route.value.split('/')[1]);
  const index = mechanic.value?.guides.findIndex((item, position) => guideId(item, position) === id);

  return (index ?? -1) + 1;
});
const guide = computed(() => mechanic.value?.guides[routeNumber.value - 1]);
const picks = computed(() => (guide.value?.switches ?? {}) as Record<string, number>);
const leagueTrees = new Map(Object.entries({ breach: 'breach', ritual: 'ritual', delirium: 'delirium', abyss: 'abyss', expedition: 'expedition', rune: 'expedition', vaal: 'vaal' }));

const preparation = computed(() => guide.value && 'preparation' in guide.value ? guide.value.preparation : undefined);

const sustain = computed(() => mechanic.value && 'sustain' in mechanic.value ? mechanic.value.sustain : undefined);
const covered = computed(() => [
  ...(sustain.value?.buy ?? []).map(row => row.type),
  ...(guide.value?.steps ?? []).flatMap(step => 'buy' in step ? (step.buy as { type: string }[]).map(row => row.type) : []),
]);

const links = computed(() => ({ known: props.known, spriteFor: props.spriteFor, onOpen: (name: string) => emit('open', name) }));
const sorted = computed(() => {
  const key = order.value;

  if (key === 'default') return strategies;

  // Mechanics without a measured figure go last.
  if (key === 'income')
    return [...strategies].sort((a, b) => (incomeOf(b.guides[0])?.divh ?? -Infinity) - (incomeOf(a.guides[0])?.divh ?? -Infinity));

  return [...strategies].sort((a, b) => a.guides[0][key] - b.guides[0][key]);
});

type Income = { divh: number, text: string, note: string, url: string, date: string };

function incomeOf(item: object): Income | undefined {
  return 'income' in item ? item.income as Income : undefined;
}

function incomeTone(item: object): string {
  const value = incomeOf(item)?.divh;

  return value === undefined ? 'none' : value < 0 ? 'loss' : 'gain';
}

watch(route, () => view.value?.scrollTo(0, 0), { flush: 'post' });

function art(id: string): string {
  return import.meta.env.BASE_URL + 'farm-guides/' + id + '.webp';
}

function back(): void {
  if (mechanic.value === undefined) {
    emit('back');

    return;
  }

  route.value = guide.value ? mechanic.value.id : '';
}
</script>
<style scoped src="./farm.css"></style>
