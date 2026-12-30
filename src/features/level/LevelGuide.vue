<template>
  <section class="level-page" aria-labelledby="level-title">
    <div class="inner page-body">
      <header class="page-head">
        <h1 id="level-title">Получить 100 лвл</h1>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <form class="inputs" @submit.prevent>
        <label>Мой уровень<input v-model.number="level" type="number" min="90" max="99"></label>
        <label>Набрано, %<input v-model.number="filled" type="number" min="0" max="99"></label>
        <label>% за карту на зоне 80<input v-model.number="perMap" type="number" min="0.1" max="20" step="0.1"></label>
        <label>Минут на карту<input v-model.number="minutes" type="number" min="1" max="30" step="0.5"></label>
        <label>Смертей в час<input v-model.number="deaths" type="number" min="0" max="20" step="0.25"></label>
        <label>Уровень зоны<select v-model.number="area">
          <option :value="79">79: T15</option>
          <option :value="80">80: T16 или T15 заражённая</option>
          <option :value="81">81: T16 заражённая</option>
          <option :value="82">82: ещё и Cleansed</option>
        </select></label>
      </form>
      <p class="note">«За карту» и «минуты» это оценка, а не средний замер: подставь свои с последней карты без табличек на опыт.</p>

      <div class="stats">
        <StatCard title="До 100 уровня" hero>{{ hours(end) }}<template #hint>чистой игры на картах</template><template #icon><Trophy :size="22" /></template></StatCard>
        <StatCard title="Осталось опыта" tone="violet">{{ millions(left) }}<template #hint>≈ {{ maps }} карт</template><template #icon><ChartNoAxesColumnIncreasing :size="22" /></template></StatCard>
        <StatCard title="Одна смерть" tone="red">{{ millions(loss) }}<template #hint>{{ ((run.omen ? omenLoss : deathLoss) * 100).toLocaleString('ru') }}% полоски, ≈ {{ deathMaps }} карты</template><template #icon><Skull :size="22" /></template></StatCard>
      </div>

      <LevelChart title="Часы до каждого уровня" :labels="labels" :series="total" :tip="totalTip" />

      <div class="boosts">
        <label :class="{ on: tablets }">
          <img :src="icon('tablet-delirium')" alt=""><input v-model="tablets" type="checkbox">
          <b>Таблички с опытом</b><em>+{{ tabletBonus * 100 }}%</em>
          <span>Три таблички по 12–18% <ModTerm en="increased Experience gain in Map" ru="увеличение получаемого опыта на карте" />.</span>
        </label>
        <label :class="{ on: omen }">
          <img v-if="spriteFor('Omen of Amelioration')" :src="spriteFor('Omen of Amelioration')" alt=""><input v-model="omen" type="checkbox">
          <b data-peek="Omen of Amelioration">Omen of Amelioration</b><em>смерть = 2,5%</em>
          <span>Вместо 10% полоски. Сгорает при смерти, держи запас.<template v-if="omenPrice"> Цена <Money unit="Divine" label>{{ omenPrice }}</Money></template></span>
        </label>
        <label :class="{ on: rune }">
          <img v-if="spriteFor(runeName)" :src="spriteFor(runeName)" alt=""><input v-model="rune" type="checkbox">
          <b :data-peek="runeName">{{ runeName }}</b><em>+{{ runeBonus * 100 }}%</em>
          <span>Руна в гнездо шлема.</span>
        </label>
      </div>

      <div class="charts">
        <LevelChart title="Часы на один уровень" bars :labels="labels" :series="each" :tip="eachTip" />
        <LevelChart title="Млн опыта на уровень, с 1 по 100" bars :labels="allLabels" :series="curve" :tip="curveTip" />
      </div>

      <h2>T15 или T16</h2>
      <table>
        <thead><tr><th scope="col">Мой уровень</th><th v-for="zone in areaLevels" :key="zone" scope="col">Зона {{ zone }}</th></tr></thead>
        <tbody>
          <tr v-for="row in zones" :key="row.level" :class="{ mine: row.level === run.level }">
            <th scope="row">{{ row.level }}</th>
            <td v-for="(share, index) in row.shares" :key="index">{{ share }}%</td>
          </tr>
        </tbody>
      </table>
      <p class="note">Сколько опыта остаётся после штрафа. 79 это T15, 80 это T16 или заражённая T15, 81 заражённая T16, 82 ещё и Cleansed.</p>

      <h2>Где качать</h2>
      <div class="places">
        <article>
          <img class="map" :src="base + 'level-guide/paradise.webp'" alt="">
          <h3>Untainted Paradise</h3>
          <p>Уникальная карта у воды: <ModTerm en="(200 — 400) % increased Experience gain in your Maps" ru="на 200–400% больше опыта на картах" />, но <ModTerm en="Monsters drop no items" ru="из монстров не падают предметы" />. Появляется на Атласе случайно: увидел, сразу забегай. Таблички на неё не действуют.</p>
          <p>Грубо как {{ paradise }} твоих карт: ≈ {{ paradiseShare }}% полоски за раз.</p>
        </article>
        <article>
          <img class="map" :src="icon('ref-waystone')" alt="">
          <h3>Между ними T16</h3>
          <p>Карты с Delirium, Breach или Abyss: там много мобов. На путевом камне бери <ModTerm en="Pack Size" ru="размер групп" />, больше магических и редких монстров. Чем выше зона, тем меньше штраф: T15 это 79, T16 (из T15 через Vaal Orb) 80, заражение даёт +1, очищенная зона иногда ещё +1. Базовый опыт монстров выше 80 не растёт, растёт только доля после штрафа: на 95 уровне зона 81 даёт примерно на 30% больше, чем 80.</p>
        </article>
      </div>

      <h2>Таблички на опыт</h2>
      <div class="tablets">
        <a v-for="tablet in tabletLinks" :key="tablet.type" :href="purchaseLink(tablet)" target="_blank" rel="noopener">
          <img :src="icon(tablet.icon)" alt="">{{ tablet.type }}<TradeMark />
        </a>
      </div>
      <p class="note">Ссылки открывают целые таблички с опытом (10 применений), мгновенная покупка, дешёвые сверху. Свои в тайнике найди копией:</p>
      <div class="copy">
        <RegexField value="&quot;experience gain&quot;" tag="Скопировать ENG" />
        <RegexField value="&quot;получаемого опыта&quot;" tag="Скопировать RU" />
      </div>
      <p>Delirium сам опыта не прибавляет, он даёт больше мобов (<ModTerm en="Delirium Monsters in Map have (15—30)% increased Pack Size" ru="группы монстров Делириума на (15–30)% больше" />), и в расчёт часов они не входят. Он самый опасный из трёх: если умираешь, убери его.</p>
      <p>Если на Атласе взят узел Дориани <b>Disengaged Safeties</b> (области карт заражены), Irradiated Tablet не нужен. Без узла это вариант поспокойнее вместо Delirium:</p>
      <div class="tablets">
        <a :href="purchaseLink(calm)" target="_blank" rel="noopener"><img :src="icon(calm.icon)" alt="">{{ calm.type }}<TradeMark /></a>
      </div>

      <h2>Как не терять</h2>
      <ul>
        <li>С 90 до 100 нужно больше опыта, чем с 1 до 90. Быстро это не берут: первый 100 уровень в 1.0 набрали примерно за <a href="https://www.pcgamer.com/games/rpg/after-92-hours-of-grinding-path-of-exile-2-player-sacrifices-level-100-character-to-become-the-first-martyr-of-its-1-0-release/" target="_blank" rel="noopener">92 часа, полной группой</a>.</li>
        <li>На 95+ не умирать важнее, чем бежать быстро. Убери из путевого камня свойства, от которых твой билд умирает.</li>
        <li>Без <b data-peek="Omen of Amelioration">Omen of Amelioration</b> в инвентаре на карту не заходи.</li>
      </ul>
      <p class="note">Штраф за разницу уровней посчитан по формуле сообщества: в файлах игры её нет, поэтому дальние уровни это оценка. Опыт по уровням из <a href="https://poe2db.tw/us/Experience" target="_blank" rel="noopener">PoE2DB</a>, бонусы карты из <a href="https://poe2db.tw/us/Untainted_Paradise" target="_blank" rel="noopener">PoE2DB</a> и гайдов декабря 2026 (<a href="https://www.gamesteed.org/guide/path-of-exile-2-how-to-reach-level-100" target="_blank" rel="noopener">Gamesteed</a>, <a href="https://epiccarry.com/blogs/poe-2-leveling-guide/" target="_blank" rel="noopener">Epiccarry</a>, <a href="https://outof.games/realms/poe2/guides/576-how-to-juice-the-untainted-paradise-map-in-path-of-exile-2/" target="_blank" rel="noopener">Out of Games</a>).</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';

import { ArrowLeft, ChartNoAxesColumnIncreasing, Skull, Trophy } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { areaLevels, deathLoss, need, omenLoss, path, penalty, runeBonus, tabletBonus, totals } from './level-100.ts';
import type { Run } from './level-100.ts';
import { purchaseLink } from '../farm/purchase-link.ts';
import ModTerm from '../../shared/components/ModTerm.vue';
import Money from '../../shared/components/Money.vue';
import RegexField from '../../shared/components/RegexField.vue';
import StatCard from '../../shared/components/StatCard.vue';
import TradeMark from '../../shared/components/TradeMark.vue';
import LevelChart from './LevelChart.vue';

const props = defineProps<{ market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const base = import.meta.env.BASE_URL;
const icon = (name: string) => `${base}item-icons/${name}.webp`;
const runeName = 'Saqawal\'s Rune of Memory';

const storageKey = 'loot.level-100';
function saved(): Partial<Run> {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<Run>;
  } catch {
    return {};
  }
}
const start = { level: 90, filled: 0, perMap: 2, minutes: 5, deaths: 0.25, tablets: true, rune: false, omen: true, area: 80, ...saved() };
const level = ref(start.level);
const filled = ref(start.filled);
const perMap = ref(start.perMap);
const minutes = ref(start.minutes);
const deaths = ref(start.deaths);
const tablets = ref(start.tablets);
const rune = ref(start.rune);
const omen = ref(start.omen);
const area = ref(start.area);

// A half-typed or empty field must not break the charts.
const within = (value: unknown, min: number, max: number) => Math.min(max, Math.max(min, Number(value) || min));
const run = computed<Run>(() => ({
  level: Math.round(within(level.value, 90, 99)),
  filled: within(filled.value, 0, 99),
  perMap: within(perMap.value, 0.1, 20),
  minutes: within(minutes.value, 1, 30),
  deaths: within(deaths.value, 0, 20),
  tablets: tablets.value,
  rune: rune.value,
  omen: omen.value,
  area: areaLevels.includes(area.value) ? area.value : 80,
}));
watch(run, value => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Without storage the numbers live until the tab is closed.
  }
});

const chosen = computed(() => path(run.value));
const plain = computed(() => path({ ...run.value, tablets: false, rune: false, omen: false }));
const end = computed(() => chosen.value.at(-1)!.total);
const hours = (value: number) => Number.isFinite(value) ? `${value < 10 ? (Math.round(value * 10) / 10).toLocaleString('ru') : Math.round(value).toLocaleString('ru')} ч` : 'никогда';
const millions = (value: number) => `${Math.round(value / 1e6).toLocaleString('ru')} млн`;
const left = computed(() => totals[99] - totals[run.value.level - 1] - need(run.value.level) * run.value.filled / 100);
const maps = computed(() => Number.isFinite(end.value) ? Math.round(end.value * 60 / run.value.minutes).toLocaleString('ru') : '∞');
const loss = computed(() => need(run.value.level) * (run.value.omen ? omenLoss : deathLoss));
const deathMaps = computed(() => (Math.round((run.value.omen ? omenLoss : deathLoss) * 1000 / run.value.perMap) / 10).toLocaleString('ru'));
// A 300% map bonus is four usual maps.
const paradise = '3–5';
const paradiseShare = computed(() => (Math.round(run.value.perMap * 40) / 10).toLocaleString('ru'));

const labels = computed(() => chosen.value.map(step => String(step.level)));
const total = computed(() => [
  { name: 'без усилений', tone: 'base' as const, values: plain.value.map(step => step.total) },
  { name: 'с выбранным', tone: 'chosen' as const, values: chosen.value.map(step => step.total) },
]);
const totalTip = (at: number) => `До ${labels.value[at]} уровня: ${hours(chosen.value[at]?.total ?? 0)}, без усилений ${hours(plain.value[at]?.total ?? 0)}`;
const each = computed(() => [{ tone: 'chosen' as const, values: chosen.value.map(step => step.hours) }]);
const eachTip = (at: number) => `${Number(labels.value[at]) - 1} → ${labels.value[at]}: ${hours(chosen.value[at]?.hours ?? 0)}`;
const allLabels = Array.from({ length: 99 }, (_, index) => String(index + 2));
const curve = [{ tone: 'chosen' as const, values: allLabels.map((_, index) => need(index + 1) / 1e6) }];
const curveTip = (at: number) => `${at + 1} → ${at + 2}: ${(Math.round(need(at + 1) / 1e4) / 100).toLocaleString('ru')} млн`;

const zones = Array.from({ length: 10 }, (_, index) => ({ level: 90 + index, shares: areaLevels.map(zone => Math.round(penalty(90 + index, zone) * 100)) }));
const omenPrice = computed(() => {
  const divines = props.market?.quotes.find(quote => quote.name === 'Omen of Amelioration')?.divines;

  return divines ? Math.round(divines * 100) / 100 : undefined;
});
// Trade ids of «increased Experience gain» from repoe-fork stat_translations.
const experienceStats = [57434274, 3666934677];
const tablet = (name: string) => ({ label: name, type: `${name} Tablet`, price: '', anyStats: experienceStats, uses: 10, icon: `tablet-${name.toLowerCase()}` });
const tabletLinks = ['Delirium', 'Breach', 'Abyss'].map(tablet);
const calm = tablet('Irradiated');
</script>

<style scoped>
.level-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1100px; margin: 0 auto; padding: 20px clamp(16px, 4cqw, 56px) 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
#app .page-head { margin-bottom: 20px; }
h1 { margin: 0; font-size: 22px; }
h2 { margin: 28px 0 10px; font-size: 18px; }
h3 { margin: 0 0 6px; font-size: 15px; }
p { margin: 8px 0; }
a { color: var(--text); text-underline-offset: 3px; }
.back { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 999px; background: var(--card); color: inherit; cursor: pointer; }
.inputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.inputs label { display: grid; gap: 4px; color: var(--muted); font-size: 12px; }
.inputs :is(input, select) { box-sizing: border-box; width: 100%; padding: 8px 12px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); color: var(--text); font: inherit; font-size: 18px; font-weight: 700; }
.note { color: var(--muted); font-size: 12.5px; }
.stats, .boosts, .places { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; margin: 14px 0; }
.boosts label { display: grid; grid-template-columns: 1fr auto; align-content: start; gap: 6px 10px; padding: 16px 18px; border: 1px solid var(--stroke); border-radius: 20px; background: var(--card); cursor: pointer; }
.boosts label.on { border-color: var(--accent); background: var(--accent-wash); }
.boosts img { width: 40px; height: 40px; object-fit: contain; }
.boosts input { width: 20px; height: 20px; margin: 0; accent-color: var(--accent-solid); }
.boosts :is(b, em, span) { grid-column: 1 / -1; }
.boosts em { font-size: 24px; font-style: normal; font-weight: 750; }
.boosts span { color: var(--muted); font-size: 12.5px; }
.charts { display: grid; gap: 12px; }
.places article { padding: 18px 20px; border: 1px solid var(--stroke); border-radius: 20px; background: var(--card); }
.map { float: right; width: 72px; height: 72px; margin-left: 10px; object-fit: contain; }
.tablets { display: flex; flex-wrap: wrap; gap: 10px; }
.tablets a { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px 8px 10px; border: 1px solid var(--stroke); border-radius: 999px; background: var(--card); font-weight: 600; text-decoration: none; }
.tablets img { width: 32px; height: 32px; object-fit: contain; }
.copy { display: flex; flex-wrap: wrap; gap: 10px; }
table { width: 100%; max-width: 520px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { padding: 5px 10px; border-bottom: 1px solid var(--stroke); text-align: right; }
th:first-child { text-align: left; }
tr.mine { background: var(--accent-wash); }
ul { margin: 0; padding-left: 20px; }
@media (max-width: 800px) { .level-page { grid-area: 2 / 1; } }
</style>
