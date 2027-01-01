<template>
  <section class="jewels page-body" :class="jewel.id">
    <header class="page-head">
      <div><h1>{{ t('Алмазные самоцветы', 'Diamond Jewels') }}</h1><small v-if="!english" class="english-title" lang="en">Diamond Jewels</small><p class="jewel-purpose">{{ t('Найди подходящий самоцвет в тайнике', 'Find a suitable jewel in your stash') }}</p></div>
      <div class="tools">
        <button class="back-jewels" type="button" :aria-label="t('Все предметы', 'All items')" @click="emit('back')"><ArrowLeft :size="17" aria-hidden="true" /><span>{{ t('Все предметы', 'All items') }}</span></button>
      </div>
    </header>

    <div class="earn">
      <div class="regex-presets" role="group" :aria-label="t('Что ищем', 'Search mode')">
        <button v-for="option in regexPresets" :key="option.id" type="button" :aria-pressed="regexPreset === option.id" @click="selectRegexPreset(option.id)">{{ t(option.ru, option.en) }}</button>
      </div>
      <div class="copy-controls">
        <div class="language-control">
          <small>{{ t('Язык игры', 'Game language') }}</small>
          <div class="copy-language" role="group" :aria-label="t('Язык игрового клиента', 'Game client language')">
            <button type="button" :aria-pressed="language === 'RU'" @click="selectLanguage('RU')">RU</button>
            <button type="button" :aria-pressed="language === 'EN'" @click="selectLanguage('EN')">EN</button>
          </div>
        </div>
        <button class="copy" type="button" @click="copyRegex(language)"><component :is="copied?.language !== language ? Copy : copied.done ? Check : AlertCircle" :size="18" aria-hidden="true" /><span>{{ t('Скопировать регулярку', 'Copy regex') }}</span></button>
        <span class="copy-feedback" role="status">{{ copied?.language === language ? (copied.done ? t('Скопировано', 'Copied') : t('Буфер недоступен', 'Clipboard unavailable')) : '' }}</span>
      </div>
      <a v-for="entry in marketLinks" :key="entry.rarity" :href="marketSearch(entry)" :title="entry.note" target="_blank" rel="noopener">{{ entry.title }} на трейде<TradeMark /></a>
      <small>{{ t(activePreset.description, activePreset.descriptionEn) }}</small>
      <small class="regex-sources">{{ t('Источники: рынок Conquerors of Wraeclast, 01.01.2027 — последние цены снятых объявлений, не подтверждённые продажи;', 'Sources: Conquerors of Wraeclast market, 2027-01-01 — last asking prices of delisted items, not confirmed sales;') }} <a href="https://poe2fun.com/gearHistory/jewels" target="_blank" rel="noopener">POE2FUN ↗</a> · <a href="https://mobalytics.gg/poe-2/builds/resurrect-chayula-ice-shot" target="_blank" rel="noopener">Ice Shot 1.0 ↗</a></small>
    </div>

    <div class="picker">
      <nav class="segment" aria-label="Цвет самоцвета">
        <button v-for="entry in jewels" :key="entry.id" :aria-pressed="jewel.id === entry.id" @click="color = entry.id">
          <img :src="art(entry.base)" alt="" draggable="false">
          <span :title="entry.ru">{{ entry.base }}</span>
        </button>
      </nav>
      <button class="howto" :aria-expanded="howto" aria-controls="diamond-recipe" @click="howto = !howto">Как получить даймонд?</button>
    </div>
    <div v-if="howto" id="diamond-recipe" class="recipe">
      <div class="flow">
        <template v-for="(entry, index) in ingredients" :key="entry.id">
          <span v-if="index" aria-hidden="true">+</span>
          <figure>
            <img :src="art(entry.base)" alt="" draggable="false">
            <figcaption :title="entry.ru">{{ entry.base }}</figcaption>
          </figure>
        </template>
        <span aria-hidden="true">→</span>
        <figure class="result">
          <img :src="art(diamond.base)" alt="" draggable="false">
          <figcaption :title="diamond.ru">{{ diamond.base }}</figcaption>
        </figure>
      </div>
      <p>Перекуй три разных цвета на Forgemaster's Bench (бывший Reforging Bench), и выйдет даймонд.</p>
      <small>Все три одной редкости и без осквернения. Даймонд выпадает неопознанным, свойства исходных камней не переносятся, уровень предмета берётся самый низкий.</small>
    </div>

    <div class="summary">
      <div class="hero">
        <img :src="art(jewel.base)" alt="" draggable="false">
        <div><strong :title="jewel.ru">{{ jewel.base }}</strong><small>{{ jewel.who }}</small></div>
      </div>
      <div v-for="row in rows" :key="row.rarity">
        <small>{{ row.title }} · ищем</small>
        <strong>{{ row.sieve.goal }}</strong>
        <small>{{ row.slots }}</small>
      </div>
      <div>
        <small>Сферы на одну попытку</small>
        <strong>{{ orbs }}</strong>
        <small>превращение, усиление, царская, возвышения</small>
      </div>
    </div>

    <section class="jewel-market" aria-labelledby="jewel-market-heading">
      <header>
        <div>
          <h2 id="jewel-market-heading">{{ t('Срез рынка', 'Market snapshot') }} · {{ jewel.base }}</h2>
          <small v-if="marketEntry">{{ marketDay }} (UTC+8) · {{ marketLeague }}</small>
          <small v-else>{{ league }}</small>
        </div>
        <a v-if="marketEntry" :href="marketEntry.sourceUrl" target="_blank" rel="noopener">POE2FUN ↗</a>
      </header>
      <template v-if="marketEntry">
        <p class="market-coverage">{{ t('Снятые объявления:', 'Delisted listings:') }} <strong>{{ marketEntry.total }}</strong> · 1–5 Div: <strong>{{ marketEntry.budgetCount }}</strong> · {{ t('Примеры:', 'Examples:') }} {{ marketEntry.examples.length }}</p>
        <div class="market-examples">
          <article v-for="example in marketEntry.examples" :key="example.name">
            <div class="market-example-head"><strong>{{ example.name }} <small>ilvl {{ example.itemLevel }}</small></strong><b>{{ example.lastAskDivine }} Div</b></div>
            <small>{{ t('Последняя цена объявления', 'Last asking price') }}</small>
            <ul><li v-for="mod in example.mods" :key="mod">{{ mod }}</li></ul>
          </article>
        </div>
        <small>{{ t('Это не подтверждённые продажи. Показаны отдельные примеры из открытого диапазона, не средняя цена и не прогноз прибыли. Проверь текущие цены на трейде.', 'These are not confirmed sales. Selected examples from the public price band, not an average or a profit forecast. Compare current trade listings.') }}</small>
      </template>
      <p v-else>{{ t('Для этой базы и лиги подтверждённого среза нет. Проверь актуальные объявления на трейде.', 'No verified snapshot for this base and league. Check current trade listings.') }}</p>
      <p class="market-budget">{{ t('Малый бюджет: сперва оцени свой камень без крафта. Если редкий камень имеет 3 свойства, из них хотя бы 2 совместимых и есть свободный слот, можно один раз добавить обычную сферу возвышения. Не окупается — продавай как есть; не докидывай валюту вслепую.', 'Small budget: price your jewel as-is first. If a rare jewel has 3 modifiers with at least 2 compatible ones and an open slot, consider a single normal Exalted Orb. Sell as-is if the craft is not worth the cost; do not blindly spend more currency.') }} <a :href="trade('rare')" target="_blank" rel="noopener">{{ t('Сравнить на трейде', 'Compare on trade') }} ↗</a></p>
    </section>

    <template v-for="row in rows" :key="jewel.id + row.rarity">
      <h2>{{ row.title }}</h2>
      <div class="cards">
        <JewelCard v-for="card in row.sieve.cards" :key="card.title + card.why" :card="card" :art="art(jewel.base)" />
      </div>
    </template>

    <h2>Крафт</h2>
    <CraftTree :key="jewel.id" :root="jewelTree(jewel)" :market="market" :sprite-for="spriteFor" />

    <h2>Жидкие эмоции: гарантированное свойство</h2>
    <p>Кидается на редкий самоцвет. Убирает случайное свойство и ставит своё, поэтому можно потерять и хорошее. Такое свойство на вещи может быть только одно.</p>
    <ul class="liquids">
      <li v-for="liquid in [...jewel.liquids, ...common]" :key="liquid.name" :data-peek="liquid.name">
        <img :src="spriteFor(liquid.name)" alt="" draggable="false">
        <span><b>{{ liquid.name }}</b><small><ModTerm :en="liquid.mod[0]" :ru="liquid.mod[1]" /></small></span>
        <strong>{{ money(liquid.name) }}</strong>
      </li>
    </ul>
    <aside>Дорогую жидкость на дешёвый самоцвет не трать: сначала сравни её цену с ценой готового.</aside>

    <div class="tools">
      <a :href="trade('magic')" target="_blank" rel="noopener">Синие на трейде<TradeMark /></a>
      <a :href="trade('rare')" target="_blank" rel="noopener">Редкие на трейде<TradeMark /></a>
      <a :href="'https://poe2db.tw/us/' + jewel.base" target="_blank" rel="noopener">Все свойства · PoE2DB ↗</a>
      <a href="https://conquestcapped.com/guides/path-of-exile-2/best-jewels/" target="_blank" rel="noopener">Гайд по ценным свойствам ↗</a>
    </div>
    <small>Что ценно, взято из гайдов. Срез самоцветов выше — история цен объявлений; текущую цену перед крафтом и продажей проверь отдельно. Цены материалов из снимка биржи{{ market ? ' · ' + market.league : '' }}.</small>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot.ts';
import type { ClientLanguage } from '#features/craft-bases/trade.ts';
import type { JewelRegexPreset } from './jewel-regex.ts';
import type { Liquid } from './data/jewel-guide.ts';

import { AlertCircle, ArrowLeft, Check, Copy } from 'lucide-vue-next';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { english } from '#i18n/locale.ts';
import { useGameLanguage } from '#shared/studio/game-language.ts';
import { jewelColor, useJewelPreferences } from './jewel-preferences.ts';
import { jewels, jewelTree } from './data/jewel-guide.ts';
import { marketDay, marketLeague, marketForJewel } from './data/jewel-market.ts';
import { jewelRegex } from './jewel-regex.ts';

import JewelCard from './JewelCard.vue';
import CraftTree from '#features/craft-bases/CraftTree.vue';
import TradeMark from '#shared/components/TradeMark.vue';
import ModTerm from '#shared/components/ModTerm.vue';

const { market, league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const color = defineModel<string>({ default: '' });
const base = import.meta.env.BASE_URL;
const preferences = useJewelPreferences();
const jewel = computed(() => jewels.find(entry => entry.id === (jewelColor(color.value) ?? preferences.color)) ?? jewels[0]);
watch(color, (value) => {
  const selected = jewelColor(value);
  if (selected !== undefined)
    preferences.select(selected);
}, { immediate: true, flush: 'sync' });
const marketEntry = computed(() => marketForJewel(jewel.value.id, league));
const rows = computed(() => [
  { rarity: 'magic' as const, title: 'Магические', slots: '1 префикс + 1 суффикс', sieve: jewel.value.magic },
  { rarity: 'rare' as const, title: 'Редкие', slots: '2 префикса + 2 суффикса', sieve: jewel.value.rare },
]);
const t = (ru: string, en: string) => english ? en : ru;
const regexPresets = [
  { id: 'combinations', ru: 'Сочетания', en: 'Combinations', description: 'Один полезный префикс и один суффикс, даже со средними роллами. Кандидаты для проверки цены, не гарантия продажи.', descriptionEn: 'One useful prefix and one suffix, even with medium rolls. Price-check candidates, not guaranteed sales.' },
  { id: 'price-check', ru: 'Прайс-чек', en: 'Price check', description: 'Сильные одиночные свойства: урон от 10%, крит/ES от 14% и другие. Кандидаты, не гарантия продажи.', descriptionEn: 'Single strong rolls: damage from 10%, crit/ES from 14%, and others. Candidates, not guaranteed sales.' },
  { id: 'pair', ru: 'Скорость + урон', en: 'Speed + damage', description: 'Скорость, щит или мана плюс урон или крит игрока. Перед продажей проверь цену.', descriptionEn: 'Speed, shield or mana plus player damage or crit. Check trade before selling.' },
  { id: 'minion', ru: 'Приспешники', en: 'Minions', description: 'Отдельно: урон или здоровье приспешников плюс их скорость или крит. Перед продажей проверь цену.', descriptionEn: 'Minion damage or life plus their speed or crit. Check trade before selling.' },
] satisfies { id: JewelRegexPreset, ru: string, en: string, description: string, descriptionEn: string }[];
const regexPreset = ref<JewelRegexPreset>('combinations');
const activePreset = computed(() => regexPresets.find(option => option.id === regexPreset.value)!);

function selectRegexPreset(value: JewelRegexPreset): void {
  regexPreset.value = value;
  copied.value = undefined;
  clearTimeout(copyTimer);
}

const { language, setLanguage } = useGameLanguage(english ? 'EN' : 'RU');
function selectLanguage(target: ClientLanguage): void {
  const changed = language.value !== target;
  setLanguage(target);
  if (changed === null || changed === undefined)
    return;

  copied.value = undefined;
  clearTimeout(copyTimer);
}

const copied = ref<{ language: ClientLanguage, done: boolean }>();
let copyTimer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(copyTimer));

async function copyRegex(target: ClientLanguage) {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(jewelRegex(target, regexPreset.value));
    copied.value = { language: target, done: true };
  } catch {
    copied.value = { language: target, done: false };
  }

  copyTimer = setTimeout(() => copied.value = undefined, 1800);
}

const howto = ref(false);
const ingredients = jewels.filter(entry => entry.id !== 'diamond');
const diamond = jewels.find(entry => entry.id === 'diamond')!;
const common: Liquid[] = [
  { name: 'Potent Liquid Ferocity', mod: ['(40–60)% increased Effect of Prefixes / Suffixes', '(40–60)% усиление префиксов или суффиксов'] },
  { name: 'Potent Liquid Contempt', mod: ['+1 Prefix or Suffix Modifier allowed', '+1 место под префикс или суффикс'] },
];

function art(name: string): string {
  return base + 'jewels/' + name + '.webp';
}

function quote(name: string): number | undefined {
  return market?.quotes.find(row => row.name === name)?.divines;
}

const orbs = computed(() => {
  const values = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Exalted Orb'].map(quote);
  const exalted = quote('Exalted Orb');
  if (!exalted || values.some(value => value === undefined)) return 'цены нет';

  return '≈ ' + (values.reduce((sum: number, value) => sum + value!, 0) / exalted).toLocaleString('ru', { maximumFractionDigits: 1 }) + ' Ex';
});

function money(name: string): string {
  const value = quote(name);
  if (value === undefined) return 'цены нет';

  const exalted = quote('Exalted Orb');
  if (value >= 0.5 || !exalted) return '≈ ' + value.toLocaleString('ru', { maximumFractionDigits: 2 }) + ' Div';

  return '≈ ' + Math.round(value / exalted).toLocaleString('ru') + ' Ex';
}

// Моды с самоцветов персонажей из poe.ninja: 100 верхних по уровню и 35 с магическими, 24 декабря.
// Одна группа Count: у магических любые 2 из списка, у редких любые 3. Сумму с весами не берём, она пропускает камень с одним высоким свойством.
// Не ставим искусственный нижний порог цены: показываем самые дешёвые актуальные объявления.
const marketLinks = [
  { rarity: 'magic', title: 'Магические', note: '2 ходовых свойства · объявления от дешёвых', count: 2 },
  { rarity: 'rare', title: 'Редкие', note: '3 ходовых свойства и больше · объявления от дешёвых', count: 3 },
] as const;
const tradeStats = [
  '3556824919', // бонус крита
  '2482852589', // максимум энергощита
  '3141070085', // стихийный урон
  '681332047', // скорость атаки
  '1030153674', // мана за убийство
  '1604736568', // мана за убийство, второй id с тем же текстом
  '2843214518', // урон атак
  '2974417149', // урон чар
  '1839076647', // урон снарядов
  '4188894176', // урон луков
  '1852872083', // урон по редким и уникальным
];

function marketSearch({ rarity, count }: typeof marketLinks[number]): string {
  return search({
    status: { option: 'securable' },
    stats: [{ type: 'count', value: { min: count }, filters: tradeStats.map(id => ({ id: 'explicit.stat_' + id })) }],
    filters: {
      type_filters: { filters: { category: { option: 'jewel' }, rarity: { option: rarity } } },
      misc_filters: { filters: { corrupted: { option: 'false' } } },
      trade_filters: { filters: { indexed: { option: '3days' } } },
    },
  }, 'asc');
}

function search(query: object, price: 'asc'): string {
  return 'https://www.pathofexile.com/trade2/search/poe2/'
    + encodeURIComponent(league) + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price } }));
}

function trade(rarity: 'magic' | 'rare'): string {
  const query = {
    type: jewel.value.base,
    status: { option: 'securable' },
    filters: {
      type_filters: { filters: { rarity: { option: rarity } } },
      misc_filters: { filters: { corrupted: { option: 'false' } } },
    },
  };

  return search(query, 'asc');
}
</script>

<style scoped>
.jewels { --gem:#e0605a; grid-area:2 / 2 / 3 / -1; min-width:0; overflow:auto; container-type:inline-size; padding:clamp(14px,2.4vw,34px); color:var(--text); background:var(--card); line-height:1.5; font-size:15px }
.ruby { --gem:#e0605a }
.emerald { --gem:#4fc27f }
.sapphire { --gem:#5b8dff }
.diamond { --gem:#cdd9ee }
header,.tools { display:flex; flex-wrap:wrap; gap:10px; align-items:center }
header { justify-content:space-between }
.back-jewels { display:flex; align-items:center; gap:6px; min-height:44px; }
@container (max-width:520px) { header { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:start; } header .tools .back-jewels { padding:0; width:44px; justify-content:center; } header .tools .back-jewels span { display:none; } }
h1,h2,p { margin:0 }
h1 { font-size:clamp(26px,3vw,36px); font-weight:500 }
.jewels > h2 { margin-block:36px 14px; font-size:19px; font-weight:600 }
p { margin-block:6px; color:var(--quiet); font-size:14px }
small { display:block; font-size:12.5px; color:var(--quiet) }
button { border:1px solid var(--stroke); background:var(--card); color:var(--text); padding:7px 13px; border-radius:11px; font:inherit; font-size:14px; cursor:pointer }
button:hover,button[aria-pressed=true] { background:var(--panel-raised) }
.english-title { margin-top: 1px; font-size: 13px; }
.jewel-purpose { color: var(--text); margin: 7px 0 0; }
.regex-presets { display:flex; flex-wrap:wrap; gap:4px; width:100%; }
.regex-presets button { min-height:36px; font-size:13px; }
.regex-presets button[aria-pressed=true] { background:var(--accent-wash); color:var(--accent); font-weight:700; }
.copy-controls { display: flex; flex-wrap: wrap; align-items: end; gap: 8px 12px; }
.language-control { display: grid; gap: 3px; }
.copy-language { display: flex; gap: 3px; border: 1px solid var(--stroke); padding: 3px; border-radius: 10px; background: var(--well); }
.copy-language button { min-height: 36px; min-width: 44px; padding: 4px 8px; border-radius: 7px; border: 0; background: none; font-size: 12px; }
.copy-language button[aria-pressed=true] { background: var(--accent-wash); color: var(--accent); font-weight: 700; }
.copy-feedback { color: var(--quiet); font-size: 12px; min-height: 18px; min-width: 76px; align-self: center; }
.copy-controls button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.earn { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-top:20px; padding:14px; background:var(--card); border:1px solid var(--stroke); border-radius:20px }
.earn .copy { min-height:44px; display:flex; align-items:center; gap:10px; padding:11px 20px; border-color:transparent; background:#4f46e5; color:white; font-weight:600; font-size:15px }
.earn .copy:hover { background:#6159f0 }
.earn a { padding:11px 16px; border:1px solid var(--stroke); border-radius:11px }
.earn a:hover { background:var(--panel-raised) }
.earn .regex-sources a { padding:0; border:0; font-size:inherit; }
.earn .regex-sources a:hover { background:none; text-decoration:underline; }
.earn small { flex-basis:100% }
@container (max-width:520px) { .earn > .copy,.earn > a { display:flex; justify-content:center; width:100% } }
.copy-controls .copy { white-space: normal; }
@container (max-width:520px) { .copy-controls { width:100%; display:grid; grid-template-columns:auto minmax(0,1fr); } .copy-controls .copy { width:100%; min-width:0; padding:9px 8px; justify-content:center; font-size:13px; } .copy-feedback { grid-column:1 / -1; min-height:0; } .copy-feedback:empty { display:none; } .copy-language button { min-height:44px; } }
.picker { display:flex; flex-wrap:wrap; align-items:center; gap:8px 18px; margin-block:22px 16px }
.howto,.howto:hover,.howto[aria-expanded=true] { padding:6px 0; border:0; border-radius:0; background:none; color:var(--accent); border-bottom:1px dashed currentcolor }
.howto:hover { color:white }
.recipe { margin-bottom:16px; padding:16px 20px; background:var(--card); border:1px solid var(--stroke); border-radius:20px }
.flow { display:flex; align-items:center; gap:clamp(6px,2cqw,18px); color:var(--quiet); font-size:20px }
.flow figure { margin:0; text-align:center; min-width:0 }
.flow img { width:min(64px,13cqw); aspect-ratio:1; object-fit:contain }
.flow figcaption { font-size:12px; color:var(--quiet) }
.flow .result img { filter:drop-shadow(0 0 14px #cdd9ee99) }
.flow .result figcaption { color:#fff }
.recipe p { margin-block:10px 2px; color:var(--text); font-size:15px }
.segment { display:flex; gap:4px; width:fit-content; max-width:100%; padding:4px; background:var(--well); border-radius:15px }
.segment button { display:flex; align-items:center; gap:8px; min-width:0; border-color:transparent; background:none; color:var(--quiet) }
.segment button[aria-pressed=true] { background:var(--panel-raised); color:white; box-shadow:0 1px 6px #0006 }
.segment img { width:26px; height:26px; object-fit:contain }
.summary { display:grid; grid-template-columns:1.25fr repeat(3,minmax(0,1fr)); background:var(--card); border:1px solid var(--stroke); border-radius:20px }
.summary > div { display:flex; flex-direction:column; justify-content:center; gap:4px; padding:18px 20px; min-width:0 }
.jewel-market { border:1px solid var(--stroke); border-radius:16px; padding:16px; background:var(--card); margin-block:14px; }
.jewel-market header { display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px 12px; align-items:center; }
.jewel-market h2 { font-size:17px; margin-bottom:3px; }
.market-coverage { font-size:13px; }
.market-examples { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:8px; margin:10px 0; }
.market-examples article { border:1px solid var(--stroke); background:var(--well); border-radius:11px; padding:10px 12px; }
.market-example-head { display:flex; justify-content:space-between; align-items:start; gap:8px; }
.market-example-head b { flex:none; color:#e3bc73; font-size:18px; }
.market-example-head strong small { font-weight:400; }
.market-examples ul { padding-left:16px; margin:8px 0 0; font-size:13px; }
.market-examples li { margin:2px 0; }
.market-budget { border-top:1px solid var(--stroke); padding-top:10px; margin-top:10px; font-size:13px; }
.summary > div + div { border-left:1px solid var(--stroke) }
.summary strong { font-size:19px; font-weight:500; line-height:1.3; text-wrap:balance }
.summary .hero { flex-direction:row; justify-content:flex-start; align-items:center; gap:14px }
.hero img { flex:none; width:92px; height:92px; object-fit:contain; filter:drop-shadow(0 0 18px color-mix(in srgb, var(--gem) 60%, transparent)) }
.hero strong { display:block; font-size:24px; color:var(--gem) }
.cards { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px }
@container (max-width:900px) {
  .summary { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .summary > div + div { border-left:0 }
  .summary > div:nth-child(n+3) { border-top:1px solid var(--stroke) }
  .summary > div:nth-child(even) { border-left:1px solid var(--stroke) }
  .cards { grid-template-columns:repeat(2,minmax(0,1fr)) }
}
@container (max-width:520px) {
  .summary,.cards { grid-template-columns:minmax(0,1fr) }
  .summary > div:nth-child(n+2) { border-top:1px solid var(--stroke); border-left:0 }
  .segment { width:100% }
  .segment button { flex:1; flex-direction:column; gap:2px; padding:6px 2px; font-size:12px }
}
a { color:var(--accent); font-size:14px; text-decoration:none }
a:hover { color:white }
.jewels > .tools { margin-top:20px; margin-bottom:8px }
.liquids { list-style:none; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr)); gap:10px; margin-block:12px; padding:0 }
.liquids li { display:flex; gap:12px; align-items:center; padding:12px 16px; background:var(--card); border:1px solid var(--stroke); border-radius:16px }
.liquids img { width:36px; height:36px; object-fit:contain }
.liquids span { margin-right:auto; min-width:0 }
.liquids strong { font-weight:500; white-space:nowrap }
aside { margin-block:14px 0; font-size:13px; color:#d5ad62 }
@media(max-width:800px) { .jewels { grid-area:2 / 1 } }
</style>
