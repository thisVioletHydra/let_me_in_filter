<template>
  <section class="level-page" aria-labelledby="level-title">
    <div class="inner page-body">
      <header class="page-head">
        <div><span class="kicker">POE 2 · 1.0.1 · {{ t('Дорожная карта', 'Roadmap') }}</span><h1 id="level-title">{{ t('Путь к 100 уровню', 'Road to level 100') }}</h1></div>
        <button class="back" :title="t('Все предметы', 'All items')" :aria-label="t('Все предметы', 'All items')" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <section class="hero" aria-labelledby="progress-title">
        <div class="hero-copy">
          <span class="kicker"><Trophy :size="16" /> {{ t('Твой финиш', 'Your finish line') }}</span>
          <div class="hero-number">95 <span>→</span> 100</div>
          <h2 id="progress-title">{{ t('Не самая жирная карта. Самый чистый опыт.', 'Not the juiciest map. The best net XP.') }}</h2>
          <p>{{ t('Собери свой маршрут, засеки серию карт, измерь чистый XP/час и подстрой сложность. Каждый новый уровень — новый замер.', 'Pick your route, time a batch of maps, measure net XP/hour and tune difficulty. Re-measure at each level.') }}</p>
          <div class="progress-fields">
            <label>{{ t('Мой уровень', 'My level') }}<select v-model.number="state.point.level" @change="atCap(state.point)"><option v-for="value in levels" :key="value" :value="value">{{ value }}</option></select></label>
            <label>{{ t('Набрано, %', 'Current XP, %') }}<input v-model.number="state.point.filled" type="number" min="0" max="99.99" step="0.01" :disabled="state.point.level === 100"></label>
          </div>
          <div class="progress-track" role="progressbar" :aria-label="t('Опыт на пути от 95 до 100', 'Experience from 95 to 100')" :aria-valuenow="Math.round(progress)" aria-valuemin="0" aria-valuemax="100"><span :style="{ width: progress + '%' }" /></div>
          <div class="track-label"><span>{{ t('Путь от 95', 'From level 95') }}: {{ format(progress, 1) }}%</span><span>{{ t('Осталось', 'Remaining') }}: {{ xp(left) }}</span></div>
        </div>
        <div class="hero-aside">
          <div class="hero-metric"><span>{{ t('До 100 по твоему замеру', 'To 100 at your measured rate') }}</span><b>{{ etaText(eta) }}</b><small>{{ t('Сценарий постоянного чистого темпа; не прогноз будущих штрафов.', 'Constant net-rate scenario, not a forecast of future penalties.') }}</small></div>
          <div class="hero-metric"><span><Skull :size="16" /> {{ t('Риск одной смерти сейчас', 'One death at your current progress') }}</span><b>{{ xp(lossNow) }} / {{ xp(protectedNow) }}</b><small>{{ t('без защиты / с активным Omen of Amelioration', 'unprotected / with active Omen of Amelioration') }}</small></div>
        </div>
      </section>

      <section class="chapter" aria-labelledby="tier-title">
        <div class="chapter-head"><span class="chapter-number">01</span><div><h2 id="tier-title">{{ t('Выбери возможности билда', 'Choose your build capability') }}</h2><p>{{ t('Это классы сложности, а не игровой режим Hardcore. Переходи выше только по замеру.', 'These are difficulty profiles, not the Hardcore game mode. Move up only after measuring.') }}</p></div></div>
        <div class="tier-select" role="group" :aria-label="t('Профиль сложности', 'Difficulty profile')">
          <button v-for="profile in tiers" :key="profile.id" type="button" :class="[profile.id, { selected: state.tier === profile.id }]" :aria-pressed="state.tier === profile.id" @click="state.tier = profile.id">
            <span class="tier-symbol"><ShieldCheck v-if="profile.id === 'casual'" :size="23" /><Layers3 v-else-if="profile.id === 'sturdy'" :size="23" /><Flame v-else :size="23" /></span>
            <strong>{{ local(profile.name) }}</strong><small>{{ local(profile.subtitle) }}</small>
          </button>
        </div>
        <article :class="['profile', current.id]">
          <div class="profile-visual">
            <img :src="asset(current.illustration)" alt="" width="100" height="100">
            <span>{{ local(current.name) }}</span>
          </div>
          <div class="profile-details">
            <div class="profile-row"><Map :size="19" /><div><h3>{{ t('Какие карты', 'Which maps') }}</h3><p>{{ local(current.map) }}</p></div></div>
            <div class="profile-row"><ShieldCheck :size="19" /><div><h3>{{ t('Чем не рисковать', 'What to avoid') }}</h3><p>{{ local(current.safety) }}</p></div></div>
            <div class="profile-row"><Layers3 :size="19" /><div><h3>{{ t('Механики', 'Mechanics') }}</h3><p>{{ local(current.mechanics) }}</p></div></div>
            <div class="profile-row"><ShoppingBag :size="19" /><div><h3>{{ t('Подготовка серии', 'Batch preparation') }}</h3><p>{{ local(current.buy) }}</p></div></div>
            <div class="guide-links"><a v-for="link in current.links" :key="link.route" :href="siteBase + link.route">{{ local(link.label) }} <ArrowUpRight :size="14" /></a></div>
          </div>
        </article>
        <div class="checklist">
          <div class="checklist-head"><strong>{{ t('Чек-лист перехода', 'Progression checklist') }}</strong><span>{{ state.checked[current.id].filter(Boolean).length }}/3</span></div>
          <label v-for="(text, index) in current.checkpoints" :key="index"><input v-model="state.checked[current.id][index]" type="checkbox"><span>{{ local(text) }}</span></label>
        </div>
      </section>

      <section class="chapter" aria-labelledby="road-title">
        <div class="chapter-head"><span class="chapter-number">02</span><div><h2 id="road-title">{{ t('Маршрут 95 → 97 → 99 → 100', 'Roadmap 95 → 97 → 99 → 100') }}</h2><p>{{ t('XP на этапы — из игровых данных. Уровень зоны и выживаемость важнее чужих рекордов.', 'Stage XP totals come from game data. Area level and survival matter more than someone else’s records.') }}</p></div></div>
        <div class="stages">
          <article v-for="stage in milestones" :key="stage.to" :class="{ complete: point.level >= stage.to, active: point.level >= stage.from && point.level < stage.to }">
            <div class="stage-top"><span class="stage-number">{{ stage.from }} → {{ stage.to }}</span><CheckCircle2 v-if="point.level >= stage.to" :size="21" /></div>
            <h3>{{ local(stage.title) }}</h3><p>{{ local(stage.text) }}</p>
            <div class="stage-band"><span>{{ t('Всего на этап', 'Total stage XP') }}</span><strong>{{ xp(remaining({ level: stage.from, filled: 0 }, stage.to)) }}</strong></div>
            <div class="stage-band"><span>{{ t('От текущего до цели', 'From current XP to milestone') }}</span><strong>{{ point.level >= stage.to ? t('Готово', 'Done') : rate > 0 ? etaText(hoursAtRate(point, rate, stage.to)) : xp(remaining(point, stage.to)) }}</strong></div>
          </article>
        </div>
        <p class="note">{{ t('T15 → зона 79. T16 выпадает в том числе при осквернении T15 → зона 80. Irradiated даёт +1, а Cleansed иногда ещё +1. Сверяй фактическую область перед входом. В 95+ штраф за разницу уровней неизбежен; универсальной формулы точного XP/час здесь не используем.', 'T15 → area 79. T16 can result from corrupting T15 → area 80. Irradiated adds +1; Cleansed sometimes adds another +1. Check the actual area on entry. Beyond 95 the level-gap penalty is unavoidable; we do not use an unverified formula for exact XP/hour.') }}</p>
      </section>

      <section class="chapter" aria-labelledby="test-title">
        <div class="chapter-head"><span class="chapter-number">03</span><div><h2 id="test-title">{{ t('Замерь свою серию карт', 'Measure your map batch') }}</h2><p>{{ t('Чистый опыт включает смерти; минуты включают подбор карт, загрузки и торговлю, если она входит в забег.', 'Net XP includes deaths; minutes include map selection, loading and trading if part of the run.') }}</p></div></div>
        <div class="measure-card">
          <div class="mode-switch" role="group" :aria-label="t('Способ измерения', 'Measurement method')">
            <button type="button" :aria-pressed="state.mode === 'sample'" @click="state.mode = 'sample'">{{ t('Замер по полоске XP', 'Track the XP bar') }}</button>
            <button type="button" :aria-pressed="state.mode === 'rate'" @click="state.mode = 'rate'">{{ t('Знаю свой XP/час', 'I know my XP/hour') }}</button>
          </div>
          <form v-if="state.mode === 'sample'" @submit.prevent>
            <div class="measure-hint"><ClipboardList :size="18" /><p>{{ t('Запиши полосу до старта, сыграй серию 10 карт, укажи итоговую полосу и всё прошедшее время. Можно перейти на следующий уровень.', 'Record your XP bar before starting, play a ten-map batch, then enter the final bar and total elapsed time. Crossing a level is supported.') }}</p></div>
            <div class="sample-grid">
              <fieldset><legend>{{ t('До серии', 'Before batch') }}</legend><label>{{ t('Уровень', 'Level') }}<select v-model.number="state.sample.before.level"><option v-for="value in levels.slice(0, -1)" :key="value" :value="value">{{ value }}</option></select></label><label>{{ t('XP, %', 'XP, %') }}<input v-model.number="state.sample.before.filled" type="number" min="0" max="99.99" step="0.01"></label></fieldset>
              <fieldset><legend>{{ t('После серии', 'After batch') }}</legend><label>{{ t('Уровень', 'Level') }}<select v-model.number="state.sample.after.level" @change="atCap(state.sample.after)"><option v-for="value in levels" :key="value" :value="value">{{ value }}</option></select></label><label>{{ t('XP, %', 'XP, %') }}<input v-model.number="state.sample.after.filled" type="number" min="0" max="99.99" step="0.01" :disabled="state.sample.after.level === 100"></label></fieldset>
            </div>
            <div class="measure-inputs"><label>{{ t('Всего минут', 'Total minutes') }}<input v-model.number="state.sample.minutes" type="number" min="1" step="0.5"></label><label>{{ t('Карт пройдено', 'Maps completed') }}<input v-model.number="state.sample.maps" type="number" min="0" step="1"></label><label>{{ t('Смертей', 'Deaths') }}<input v-model.number="state.sample.deaths" type="number" min="0" step="1"></label></div>
            <div class="sample-actions"><button type="button" class="quiet-button" @click="startSample">{{ t('Подставить текущий XP в старт', 'Use current XP as start') }}</button><button type="button" class="quiet-button" :disabled="!result" @click="useAfter">{{ t('Сохранить итог как текущий XP', 'Use result as current XP') }}</button></div>
          </form>
          <form v-else @submit.prevent>
            <label class="rate-input">{{ t('Чистый XP в час, млн', 'Net XP per hour, millions') }}<input v-model.number="state.rate" type="number" min="0" step="0.1" placeholder="—"></label>
            <p class="note">{{ t('Введи фактический средний темп за серию с учётом смертей и времени. Не ставь чужую цифру.', 'Enter your actual batch average including deaths and time. Do not use somebody else’s rate.') }}</p>
          </form>
          <div class="measurement-results" aria-live="polite">
            <div><span>{{ t('Чистый XP/час', 'Net XP/hour') }}</span><strong :class="{ loss: rate < 0 }">{{ resultLabel }}</strong></div>
            <div><span>{{ t('Опыт до 100', 'XP remaining') }}</span><strong>{{ xp(left) }}</strong></div>
            <div><span>{{ t('Время до цели при этом темпе', 'Time to goal at this rate') }}</span><strong>{{ etaText(eta) }}</strong></div>
          </div>
          <p v-if="state.mode === 'sample' && result" class="feedback" :class="{ warning: result.rate <= 0 || state.sample.deaths > 0 }"><Info :size="18" /><span>{{ feedback }}</span></p>
          <p v-else-if="state.mode === 'sample'" class="feedback warning"><Info :size="18" />{{ t('Укажи корректные уровни, проценты, время, карты и смерти.', 'Enter valid levels, percentages, elapsed time, maps and deaths.') }}</p>
          <p v-else class="note">{{ t('Пересчитывай темп на каждом уровне. Время — постоянный сценарий, а не обещание.', 'Re-measure every level. Time is a constant-rate scenario, not a promise.') }}</p>
          <div v-if="state.mode === 'sample'" class="compare">
            <button type="button" class="quiet-button" :disabled="!result || result.rate <= 0" @click="saveBaseline">{{ t('Запомнить серию для сравнения', 'Save batch as baseline') }}</button>
            <div v-if="state.baseline"><span>{{ t('База', 'Baseline') }} · lvl {{ state.baseline.level }} · {{ xp(state.baseline.rate) }}/{{ t('ч', 'h') }}</span><strong v-if="comparison !== undefined" :class="{ loss: comparison < 0 }">{{ comparison > 0 ? '+' : '' }}{{ format(comparison, 1) }}%</strong><small v-else>{{ t('Для сравнения замерь на том же уровне.', 'Compare at the same level.') }}</small></div>
          </div>
        </div>
      </section>

      <section class="chapter" aria-labelledby="safety-title">
        <div class="chapter-head"><span class="chapter-number">04</span><div><h2 id="safety-title">{{ t('Опыт и защита в одном месте', 'XP and safety in one place') }}</h2><p>{{ t('Эти бонусы существуют в 1.0.1, но калькулятор не прибавляет их второй раз к измеренному XP.', 'These bonuses exist in 1.0.1, but the calculator never adds them again on top of measured XP.') }}</p></div></div>
        <div class="utility-grid">
          <article class="utility"><img v-if="spriteFor('Omen of Amelioration')" :src="spriteFor('Omen of Amelioration')" alt="" width="50" height="50"><Skull v-else :size="32" /><h3>Omen of Amelioration</h3><b>{{ t('−75% утраты опыта', '−75% XP loss') }}</b><p>{{ t('Перед входом активируй. В endgame обычная смерть стоит до 10% полоски, с оменом до 2,5%; уровень не отнимается. Проверь запас после смерти.', 'Activate before entering. Endgame death costs up to 10% of the bar, or 2.5% with the Omen; it cannot remove a level. Check your spare after a death.') }}</p><p v-if="omenPrice" class="note">{{ t('Снимок рынка', 'Market snapshot') }} · <Money unit="Divine" label>{{ omenPrice }}</Money></p></article>
          <article class="utility"><img :src="asset('item-icons/tablet-irradiated.webp')" alt="" width="50" height="50"><h3>{{ t('Плитки и эффективность', 'Tablets and effectiveness') }}</h3><b>12–18% XP</b><p>{{ t('Мод increased Experience gain in Map на обычной плитке. Ставь на реально открытые слоты. Каждые +2% Monster Effectiveness дают +1% опыта, но и +2% стойкости монстров.', 'The increased Experience gain in Map modifier on a regular tablet. Use available slots. Each +2% Monster Effectiveness gives +1% XP, but also +2% monster toughness.') }}</p></article>
          <article class="utility"><img :src="asset('level-guide/paradise.webp')" alt="" width="50" height="50"><h3>Untainted Paradise</h3><b>200–400% increased XP</b><p>{{ t('Уникальная карта с бонусом опыта и без дропа предметов. Если доступна — оцени безопасность, пройди отдельно и запиши итог. Не обещаем конкретный % полоски.', 'A unique map with bonus XP and no item drops. If available, assess safety, run separately and log the result. No guaranteed XP bar percentage.') }}</p></article>
          <article class="utility"><img v-if="spriteFor(runeName)" :src="spriteFor(runeName)" alt="" width="50" height="50"><Sparkles v-else :size="32" /><h3>{{ runeName }}</h3><b>+2% XP</b><p>{{ t('Руна в шлем. Не меняй критически важную защиту ради 2% XP: сначала сравни выживаемость.', 'A helmet rune. Do not sacrifice critical defences for 2% XP; compare survivability first.') }}</p></article>
        </div>
        <div class="trade-box"><h3>{{ t('Поиск плиток с XP', 'Find XP tablets') }}</h3><div class="tablets"><a v-for="tablet in tabletLinks" :key="tablet.type" :href="purchaseLink(tablet, market?.league)" target="_blank" rel="noopener"><img :src="asset('item-icons/' + tablet.icon + '.webp')" alt="" width="28" height="28">{{ tablet.type }}<TradeMark /></a></div><div class="copy"><RegexField value="&quot;experience gain&quot;" :tag="t('Скопировать ENG', 'Copy ENG')" /><RegexField value="&quot;получаемого опыта&quot;" :tag="t('Скопировать RU', 'Copy RU')" /></div><p class="note">{{ t('Трейд по 10 применениям. Цена и число слотов зависят от карты и рынка.', 'Trade search for ten remaining uses. Prices and slot count depend on the map and market.') }}</p></div>
      </section>

      <details class="evidence"><summary>{{ t('Источники, версии и проверенные числа', 'Sources, versions and verified figures') }}</summary>
        <p class="note">{{ t('Проверено 01.01.2027, патч 1.0/1.0.1. Чек-листы и классы — рекомендации для замера, не правила игры.', 'Checked 1 Jan 2027, patch 1.0/1.0.1. Checklists and difficulty profiles are testing advice, not game rules.') }}</p>
        <ul><li v-for="source in sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener">{{ source.label }} ↗</a> — {{ local(source.detail) }}</li></ul>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot.ts';
import type { Point, Text } from './roadmap.ts';

import { ArrowLeft, ArrowUpRight, CheckCircle2, ClipboardList, Flame, Info, Layers3, Map, ShieldCheck, ShoppingBag, Skull, Sparkles, Trophy } from 'lucide-vue-next';
import { computed, reactive, watch } from 'vue';
import { english, siteBase } from '#i18n/locale.ts';
import { purchaseLink } from '#features/farm/purchase-link.ts';
import { experience, hoursAtRate, measured, milestones, nextDeathCost, readyForMore, remaining, sources, tiers, validPoint } from './roadmap.ts';
import { totals } from './level-100.ts';
import { useLevelRunStore } from './run-store.ts';

import Money from '#shared/components/Money.vue';
import RegexField from '#shared/components/RegexField.vue';
import TradeMark from '#shared/components/TradeMark.vue';

const { market, spriteFor } = defineProps<{ market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();

const t = (ru: string, en: string) => english ? en : ru;
const local = (text: Text) => text[english ? 1 : 0];
const asset = (path: string) => import.meta.env.BASE_URL + path;
const levels = [95, 96, 97, 98, 99, 100];
const store = useLevelRunStore();
const state = reactive(JSON.parse(JSON.stringify(store.saved)) as typeof store.saved);
watch(state, () => store.save(JSON.parse(JSON.stringify(state)) as typeof store.saved), { deep: true });

const point = computed(() => validPoint(state.point) ? state.point : { level: 95, filled: 0 });
const current = computed(() => tiers.find(profile => profile.id === state.tier) ?? tiers[0]!);
const left = computed(() => remaining(point.value));
const progress = computed(() => (experience(point.value) - totals[94]!) / (totals[99]! - totals[94]!) * 100);
const lossNow = computed(() => nextDeathCost(point.value, false));
const protectedNow = computed(() => nextDeathCost(point.value, true));
const result = computed(() => measured(state.sample));
const rate = computed(() => state.mode === 'sample' ? result.value?.rate ?? 0 : Number.isFinite(state.rate) && state.rate > 0 ? state.rate * 1e6 : 0);
const eta = computed(() => hoursAtRate(point.value, rate.value));
const format = (value: number, digits = 1) => value.toLocaleString(english ? 'en' : 'ru', { maximumFractionDigits: digits });
const xp = (value: number) => `${format(value / 1e6, 2)} ${t('млн XP', 'm XP')}`;
const etaText = (value: number) => Number.isFinite(value) ? value === 0 ? t('Готово', 'Done') : `${format(value, 1)} ${t('ч', 'h')}` : t('—', '—');
const resultLabel = computed(() => state.mode === 'sample' && !result.value || state.mode === 'rate' && !rate.value ? '—' : `${xp(rate.value)}/${t('ч', 'h')}`);

function atCap(value: Point): void {
  if (value.level === 100)
    value.filled = 0;
}

function startSample(): void {
  state.sample.before = { ...point.value };
  state.sample.after = { ...point.value };
}

function useAfter(): void {
  if (result.value)
    state.point = { ...state.sample.after };
}

function saveBaseline(): void {
  if (result.value && result.value.rate > 0)
    state.baseline = { rate: result.value.rate, level: state.sample.before.level };
}

const comparison = computed(() => {
  const baseline = state.baseline;
  const matches = baseline !== undefined && baseline.level === state.sample.before.level && baseline.rate > 0;
  if (baseline === undefined || result.value === undefined || matches === false)
    return undefined;

  return (result.value.rate / baseline.rate - 1) * 100;
});

const feedback = computed(() => {
  if (result.value === undefined)
    return '';

  if (result.value.rate <= 0)
    return t('Прирост не положительный. Уменьши сложность и повтори серию; не прибавляй туман или новые моды.', 'No positive gain. Lower difficulty and repeat the batch; do not add fog or new modifiers.');

  if (state.sample.deaths > 0)
    return t('Темп положительный, но были смерти. Остановись, устрани причину и сравни безопасную серию. Потери уже учтены в цифре.', 'Positive pace, but deaths occurred. Pause, fix the cause and compare a safer batch. Losses are already included.');

  if (readyForMore(state.sample, result.value))
    return t('10+ карт без смертей: можно проверить ровно одно усиление. Сохрани базовый темп для сравнения.', 'Ten or more deathless maps: test exactly one additional difficulty factor. Save this baseline for comparison.');

  return t('Чистый темп положительный, без смертей. Доведи контрольную серию до 10 карт перед сменой сложности.', 'Positive, deathless net pace. Complete ten baseline maps before raising difficulty.');
});

const omenPrice = computed(() => {
  const divines = market?.quotes.find(quote => quote.name === 'Omen of Amelioration')?.divines;

  return divines ? Math.round(divines * 100) / 100 : undefined;
});
const runeName = 'Saqawal\'s Rune of Memory';
const experienceStats = [57434274, 3666934677];
const tabletLinks = ['Irradiated', 'Breach', 'Abyss', 'Delirium'].map(name => ({ label: name, type: `${name} Tablet`, price: '', anyStats: experienceStats, uses: 10, icon: `tablet-${name.toLowerCase()}` }));
</script>

<style scoped>
.level-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1200px; margin: 0 auto; padding: 24px clamp(14px, 3.7cqw, 48px) 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
#app .page-head { margin-bottom: 20px; }
h1 { margin: 2px 0 0; font-size: clamp(24px, 4cqw, 34px); line-height: 1.15; }
h2, h3, p { margin: 0; }
h2 { font-size: clamp(18px, 2.5cqw, 24px); line-height: 1.3; }
h3 { font-size: 14px; line-height: 1.4; }
.kicker { color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; display: inline-flex; gap: 6px; align-items: center; }
.back { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--stroke); border-radius: 50%; background: var(--card); color: inherit; cursor: pointer; }
.hero { padding: clamp(18px, 3.4cqw, 30px); display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0,.9fr); align-items: center; gap: 24px; border: 1px solid #a295f054; border-radius: 25px; background: radial-gradient(ellipse at 0 0,#6d57d240, transparent 65%), linear-gradient(150deg,#172037,#171829 75%); color: #f1f0fd; box-shadow: var(--shadow); }
.hero .kicker { color: #c4b9ff; }
.hero-number { font-size: clamp(44px, 8cqw, 74px); font-weight: 800; line-height: 1.15; letter-spacing: -.07em; color: #efeaff; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hero-number span { color: #ae9fff; font-weight: 400; }
.hero-copy h2 { font-size: clamp(19px, 3.2cqw, 26px); margin: 4px 0 7px; }
.hero p { color: #c6c9e0; }
.hero-aside { display: grid; gap: 10px; }
.hero-metric { background: #0c102341; border: 1px solid #a295f036; border-radius: 16px; padding: 15px; display: grid; gap: 5px; min-width: 0; }
.hero-metric span { color: #c6c9e0; font-size: 12px; display: flex; align-items: center; gap: 6px; }
.hero-metric b { font-size: clamp(18px, 2.7cqw, 30px); line-height: 1.25; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.hero-metric small, .track-label { color:#b8b8d3; font-size:12px; }
.progress-fields { display: grid; grid-template-columns: repeat(2, minmax(0,120px)); gap: 12px; margin-top: 17px; }
.progress-fields label, .measure-inputs label, fieldset label, .rate-input { min-width: 0; display: grid; gap: 5px; color: var(--muted); font-size: 12px; font-weight: 600; }
.progress-fields label { color: #d0c7f1; }
:is(input[type=number],select) { box-sizing: border-box; min-width: 0; width: 100%; padding: 10px 12px; border: 1px solid var(--stroke); border-radius: 11px; background: var(--well); color: var(--text); font: inherit; font-size: 16px; font-variant-numeric: tabular-nums; font-weight: 650; }
.progress-fields :is(input,select) { color: #f2efff; background: #0f1329; border-color:#7067ab; }
.progress-track { height: 8px; border-radius: 20px; background: #090c2080; overflow: hidden; margin-top: 17px; }
.progress-track span { display: block; width: 0; height: 100%; border-radius: 20px; background: linear-gradient(90deg,#9586ff,#d8bdff); transition: width .25s ease; }
.track-label { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:6px; flex-wrap:wrap; }
.chapter { margin-top: 30px; }
.chapter-head { display:flex; align-items:flex-start; gap:12px; margin-bottom:15px; }
.chapter-number { color: var(--accent); border: 1px solid var(--stroke); background: var(--accent-wash); border-radius:10px; flex:none; width:36px; height:36px; display:grid; place-items:center; font-weight:800; font-variant-numeric:tabular-nums; }
.chapter-head p, .note { color:var(--muted); font-size:12.5px; margin:5px 0 0; }
.tier-select { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
.casual { --tier: #65d2a7; --tint: #65d2a715; }
.sturdy { --tier: #e7be68; --tint: #e7be6815; }
.hard { --tier: #ed8e8e; --tint: #ed8e8e15; }
.tier-select button { display:grid; justify-items:start; gap:6px; appearance:none; font:inherit; color:var(--text); background:var(--card); padding:14px 15px; text-align:left; min-width:0; border:1px solid var(--stroke); border-radius:16px; cursor:pointer; transition: border-color .15s, background .15s; }
.tier-select button.selected { border-color:var(--tier); background:var(--tint); box-shadow: inset 0 0 0 1px var(--tint); }
.tier-symbol { width:36px; height:36px; display:grid; place-items:center; color:var(--tier); background:var(--tint); border-radius:10px; }
.tier-select strong { font-size:18px; line-height:1.2; }
.tier-select small { color:var(--muted); line-height:1.4; font-size:12px; }
.profile { display:grid; grid-template-columns: 145px minmax(0, 1fr); overflow:hidden; border:1px solid var(--stroke); border-radius:19px; margin-top:12px; background:var(--card); }
.profile-visual { display:grid; place-content:center; justify-items:center; min-width:0; min-height:140px; background:radial-gradient(ellipse at center,var(--tint),transparent 80%); color:var(--tier); gap:9px; padding:14px; font-weight:700; }
.profile-visual img { max-width:100%; height:auto; object-fit:contain; filter:drop-shadow(0 6px 12px #0005); }
.profile-details { display:grid; grid-template-columns:repeat(2,minmax(0, 1fr)); gap:14px 19px; padding:18px 18px 16px; }
.profile-row { display:flex; gap:9px; min-width:0; }
.profile-row > svg { color:var(--tier); flex:none; margin-top:1px; }
.profile-row p { color:var(--muted); margin-top:4px; font-size:13px; overflow-wrap:anywhere; }
.guide-links { grid-column:1/-1; display:flex; flex-wrap:wrap; gap:8px; }
.guide-links a, .tablets a { display:inline-flex; align-items:center; gap:6px; min-height:37px; border:1px solid var(--stroke); padding:7px 10px; border-radius:11px; background:var(--well); color:var(--text); text-decoration:none; font-size:12px; font-weight:650; }
.checklist { border:1px solid var(--stroke); background:var(--card); border-radius:16px; margin-top:11px; padding:13px 16px; }
.checklist-head { display:flex; justify-content:space-between; align-items:center; }
.checklist-head span { font-weight:700; color:var(--accent); }
.checklist label { display:flex; gap:10px; align-items:flex-start; padding:8px 0; cursor:pointer; color:var(--muted); }
.checklist label + label { border-top:1px solid var(--stroke); }
.checklist input { accent-color:var(--accent); width:18px; height:18px; margin:2px 0 0; flex:none; }
.stages { display:grid; grid-template-columns:repeat(3,minmax(0, 1fr)); gap:11px; }
.stages article { border:1px solid var(--stroke); border-radius:18px; background:var(--card); padding:16px; min-width:0; display:flex; flex-direction:column; gap:9px; }
.stages article.active { border-color:var(--accent); background:var(--accent-wash); }
.stages article.complete { border-color:#65d2a74a; }
.stage-top { display:flex; align-items:center; justify-content:space-between; color:var(--gain); }
.stage-number { font-size:25px; font-weight:800; color:var(--accent); font-variant-numeric:tabular-nums; }
.stages p { font-size:13px; color:var(--muted); flex:1; }
.stage-band { display:flex; flex-direction:column; gap:1px; padding-top:7px; border-top:1px solid var(--stroke); }
.stage-band span { color:var(--muted); font-size:11px; }
.stage-band strong { color:var(--text); font-size:15px; }
.measure-card, .trade-box, .evidence { padding:18px; border-radius:18px; background:var(--card); border:1px solid var(--stroke); min-width:0; }
.mode-switch { display:grid; grid-template-columns:repeat(2,minmax(0, 1fr)); gap:8px; margin-bottom:16px; }
.mode-switch button, .quiet-button { min-height:40px; background:var(--well); border:1px solid var(--stroke); border-radius:10px; color:var(--text); font:inherit; font-size:13px; font-weight:650; padding:8px 12px; cursor:pointer; }
.mode-switch button[aria-pressed=true] { border-color:var(--accent); color:var(--accent); background:var(--accent-wash); }
.measure-hint { display:flex; align-items:flex-start; gap:8px; color:var(--muted); font-size:13px; margin-bottom:12px; }
.measure-hint svg { color:var(--accent); flex:none; }
.sample-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
fieldset { min-width:0; margin:0; padding:10px 12px 12px; border:1px solid var(--stroke); border-radius:12px; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
legend { padding:0 5px; color:var(--text); font-weight:650; font-size:13px; }
.measure-inputs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:9px; margin-top:12px; }
.sample-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
.quiet-button:disabled { opacity:.45; cursor:not-allowed; }
.rate-input { max-width:260px; }
.measurement-results { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin-top:15px; }
.measurement-results > div { min-width:0; background:var(--well); border:1px solid var(--stroke); padding:12px; border-radius:12px; display:grid; gap:3px; align-content:start; }
.measurement-results span { color:var(--muted); font-size:11px; }
.measurement-results strong { font-size:clamp(17px,2.4cqw,25px); overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.loss { color:var(--loss); }
.feedback { display:flex; align-items:flex-start; gap:8px; margin-top:12px; color:var(--gain); background:#65d2a714; padding:11px; border-radius:11px; font-size:13px; }
.feedback.warning { color:var(--gold); background:#e7be6815; }
.feedback svg { flex:none; }
.compare { display:flex; flex-wrap:wrap; align-items:center; gap:10px; justify-content:space-between; border-top:1px solid var(--stroke); margin-top:15px; padding-top:14px; }
.compare > div { display:grid; font-size:12px; color:var(--muted); gap:2px; }
.compare strong { font-size:17px; color:var(--gain); }
.compare strong.loss { color:var(--loss); }
.utility-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:11px; }
.utility { display:grid; align-content:start; gap:7px; padding:14px; border:1px solid var(--stroke); border-radius:16px; background:var(--card); min-width:0; }
.utility > img { object-fit:contain; }
.utility > svg { color:var(--accent); }
.utility h3 { overflow-wrap:anywhere; }
.utility strong, .utility b { color:var(--accent); font-size:17px; font-variant-numeric:tabular-nums; }
.utility p { font-size:12.5px; color:var(--muted); }
.trade-box { margin-top:12px; }
.tablets, .copy { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
.tablets img { object-fit:contain; }
.evidence { margin-top:22px; }
.evidence summary { cursor:pointer; font-weight:700; }
.evidence ul { margin:10px 0 0; padding-left:20px; color:var(--muted); font-size:12px; }
.evidence li { margin:5px 0; overflow-wrap:anywhere; }
.evidence a { color:var(--accent); text-underline-offset:2px; }
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
@container (max-width: 740px) {
  .hero { grid-template-columns:minmax(0,1fr); gap:15px; }
  .hero-aside, .utility-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .profile { grid-template-columns:90px minmax(0,1fr); }
  .profile-details { grid-template-columns:minmax(0,1fr); }
  .stages { grid-template-columns:minmax(0,1fr); }
}
@container (max-width: 480px) {
  .inner { padding:15px 12px 44px; }
  .hero { border-radius:18px; padding:16px; }
  .hero-aside { grid-template-columns:minmax(0,1fr); }
  .tier-select { grid-template-columns:minmax(0,1fr); }
  .tier-select button { grid-template-columns:36px minmax(0,1fr); align-items:center; gap:3px 10px; padding:10px 12px; }
  .tier-symbol { grid-row:1 / span 2; }
  .tier-select small { grid-column:2; }
  .profile { grid-template-columns:minmax(0,1fr); }
  .profile-visual { display:flex; justify-content:flex-start; align-items:center; min-height:0; padding:9px 16px; }
  .profile-visual img { width:50px; height:50px; }
  .profile-details { padding:14px; }
  .sample-grid { grid-template-columns:minmax(0,1fr); gap:8px; }
  .measure-card, .trade-box, .evidence { padding:13px; }
  .measure-inputs { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .measurement-results { grid-template-columns:minmax(0,1fr); }
  .utility-grid { grid-template-columns:minmax(0,1fr); }
  .utility { grid-template-columns:44px minmax(0,1fr); align-items:center; }
  .utility img, .utility > svg { width:40px; height:40px; grid-row:1/span 2; }
  .utility p { grid-column:1/-1; }
  .mode-switch button { padding:7px; }
}
@media (max-width:800px) { .level-page { grid-area:2 / 1; } }
@media (prefers-reduced-motion:reduce) { .progress-track span, .tier-select button { transition:none; } }
</style>
