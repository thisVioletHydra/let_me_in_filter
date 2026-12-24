<template>
  <section class="jewels page-body" :class="jewel.id">
    <header class="page-head">
      <div><h1>Diamond Jewels</h1></div>
      <div class="tools">
        <button v-for="lang in languages" :key="lang" :aria-pressed="language === lang" @click="language = lang">{{ lang }}</button>
        <button @click="emit('back')">← Все предметы</button>
      </div>
    </header>

    <div class="stash">
      <div>
        <small>Дорогие под атаку: скорость атаки + урон или крит</small>
        <RegexField :value="query.attack" />
      </div>
      <div>
        <small>Дорогие под чары: скорость чар + урон, щит или крит</small>
        <RegexField :value="query.spell" />
      </div>
      <div>
        <small>Ходовые пары без скорости: щит, мана или стихии + крит или урон с маны</small>
        <RegexField :value="query.meta" />
      </div>
      <p>Вставляй по очереди в поиск тайника. Камни сначала опознай, EN/RU должен совпадать с языком игры. Строки узкие и показывают кандидатов, а не цену: перед продажей сделай прайс-чек. Пара «урон от чар + скорость чар» проверена 24 декабря: с восстановлением маны за убийство просят от 3–4 Chaos.</p>
    </div>

    <div class="market">
      <a v-for="entry in marketLinks" :key="entry.rarity" :href="marketSearch(entry)" target="_blank" rel="noopener">
        <strong>{{ entry.title }} на трейде ↗</strong>
        <small>все камни · {{ entry.note }}</small>
      </a>
      <p>Моды взяты с самоцветов персонажей на poe.ninja: крит, энергощит, стихийный урон, скорость атаки, мана за убийство и урон по типу. Топы носят редкие и уникальные, магические почти не берут. Свежие лоты за 3 дня, дешёвые сверху. Клик по цене лота переворачивает порядок. Это цены продавцов, а не продажи.</p>
    </div>

    <div class="picker">
      <nav class="segment" aria-label="Цвет самоцвета">
        <button v-for="entry in jewels" :key="entry.id" :aria-pressed="jewel.id === entry.id" @click="color = entry.id">
          <img :src="art(entry.base)" alt="" draggable="false">
          <span>{{ language === 'EN' ? entry.base : entry.ru }}</span>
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
            <figcaption>{{ language === 'EN' ? entry.base : entry.ru }}</figcaption>
          </figure>
        </template>
        <span aria-hidden="true">→</span>
        <figure class="result">
          <img :src="art(diamond.base)" alt="" draggable="false">
          <figcaption>{{ language === 'EN' ? diamond.base : diamond.ru }}</figcaption>
        </figure>
      </div>
      <p>Перекуй три разных цвета на Forgemaster's Bench (бывший Reforging Bench), и выйдет даймонд.</p>
      <small>Все три одной редкости и без осквернения. Даймонд выпадает неопознанным, свойства исходных камней не переносятся, уровень предмета берётся самый низкий.</small>
    </div>

    <div class="summary">
      <div class="hero">
        <img :src="art(jewel.base)" alt="" draggable="false">
        <div><strong>{{ language === 'EN' ? jewel.base : jewel.ru }}</strong><small>{{ jewel.who }}</small></div>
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

    <template v-for="row in rows" :key="jewel.id + row.rarity">
      <h2>{{ row.title }}</h2>
      <div class="cards">
        <JewelCard v-for="card in row.sieve.cards" :key="card.title + card.why" :card="card" :art="art(jewel.base)" :language="language" />
      </div>
    </template>

    <h2>Крафт</h2>
    <CraftTree :key="jewel.id" :root="jewelTree(jewel)" :language="language" :market="market" :sprite-for="spriteFor" />

    <h2>Жидкие эмоции: гарантированное свойство</h2>
    <p>Кидается на редкий самоцвет. Убирает случайное свойство и ставит своё, поэтому можно потерять и хорошее. Такое свойство на вещи может быть только одно.</p>
    <ul class="liquids">
      <li v-for="liquid in [...jewel.liquids, ...common]" :key="liquid.name">
        <img :src="spriteFor(liquid.name)" alt="" draggable="false">
        <span><b>{{ local(liquid.name, language) }}</b><small>{{ language === 'EN' ? liquid.mod[0] : liquid.mod[1] }}</small></span>
        <strong>{{ money(liquid.name) }}</strong>
      </li>
    </ul>
    <aside>Дорогую жидкость на дешёвый самоцвет не трать: сначала сравни её цену с ценой готового.</aside>

    <div class="tools">
      <a :href="trade('magic')" target="_blank" rel="noopener">Синие на трейде ↗</a>
      <a :href="trade('rare')" target="_blank" rel="noopener">Редкие на трейде ↗</a>
      <a :href="'https://poe2db.tw/' + (language === 'EN' ? 'us' : 'ru') + '/' + jewel.base" target="_blank" rel="noopener">Все свойства · PoE2DB ↗</a>
      <a href="https://conquestcapped.com/guides/path-of-exile-2/best-jewels/" target="_blank" rel="noopener">Гайд по ценным свойствам ↗</a>
    </div>
    <small>Что ценно, взято из гайдов. Цены самих самоцветов не проверены: перед крафтом и продажей смотри трейд. Цены материалов из снимка биржи{{ market ? ' · ' + market.league : '' }}.</small>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';
import type { ClientLanguage } from '../../studio/crafting/trade.ts';
import type { Liquid } from '../../data/jewel-guide.ts';

import { computed, ref } from 'vue';
import { jewels, jewelTree } from '../../data/jewel-guide.ts';
import { jewelRegex } from '../../studio/jewel-regex.ts';
import { local } from './material-name.ts';

import JewelCard from './JewelCard.vue';
import RegexField from '../shared/RegexField.vue';
import CraftTree from './CraftTree.vue';

const { market, league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const color = defineModel<string>({ default: '' });
const base = import.meta.env.BASE_URL;
const languages = ['EN', 'RU'] as const;
const language = ref<ClientLanguage>('EN');
const jewel = computed(() => jewels.find(entry => entry.id === color.value) ?? jewels[0]);
const rows = computed(() => [
  { rarity: 'magic' as const, title: 'Магические', slots: '1 префикс + 1 суффикс', sieve: jewel.value.magic },
  { rarity: 'rare' as const, title: 'Редкие', slots: '2 префикса + 2 суффикса', sieve: jewel.value.rare },
]);
const query = computed(() => jewelRegex(language.value));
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
// Нижняя цена в эквиваленте Exalted.
const marketLinks = [
  { rarity: 'magic', title: 'Магические', note: '2 ходовых свойства · от 30 Ex', min: 30, count: 2 },
  { rarity: 'rare', title: 'Редкие', note: '3 ходовых свойства и больше · от 100 Ex', min: 100, count: 3 },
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

function marketSearch({ rarity, min, count }: typeof marketLinks[number]): string {
  return search({
    status: { option: 'securable' },
    stats: [{ type: 'count', value: { min: count }, filters: tradeStats.map(id => ({ id: 'explicit.stat_' + id })) }],
    filters: {
      type_filters: { filters: { category: { option: 'jewel' }, rarity: { option: rarity } } },
      misc_filters: { filters: { corrupted: { option: 'false' } } },
      trade_filters: { filters: { price: { min }, indexed: { option: '3days' } } },
    },
  }, 'asc');
}

function search(query: object, price: 'asc'): string {
  return 'https://' + (language.value === 'EN' ? 'www' : 'ru') + '.pathofexile.com/trade2/search/poe2/'
    + encodeURIComponent(league) + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price } }));
}

function trade(rarity: 'magic' | 'rare'): string {
  const query = {
    type: language.value === 'EN' ? jewel.value.base : jewel.value.ru,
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
.jewels { --gem:#e0605a; grid-area:2 / 2 / 3 / -1; min-width:0; overflow:auto; container-type:inline-size; padding:clamp(14px,2.4vw,34px); color:#eff4ff; background:#131c2c; line-height:1.5; font-size:15px }
.ruby { --gem:#e0605a }
.emerald { --gem:#4fc27f }
.sapphire { --gem:#5b8dff }
.diamond { --gem:#cdd9ee }
header,.tools { display:flex; flex-wrap:wrap; gap:10px; align-items:center }
header { justify-content:space-between }
h1,h2,p { margin:0 }
h1 { font-size:clamp(26px,3vw,36px); font-weight:500 }
.jewels > h2 { margin-block:36px 14px; font-size:19px; font-weight:600 }
p { margin-block:6px; color:#93a1ba; font-size:14px }
small { display:block; font-size:12.5px; color:#93a1ba }
button { border:1px solid #2a364d; background:#1a2436; color:#dceaff; padding:7px 13px; border-radius:11px; font:inherit; font-size:14px; cursor:pointer }
button:hover,button[aria-pressed=true] { background:#2b3a55 }
.stash { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px 14px; margin-top:20px }
.stash > div { display:flex; flex-direction:column; justify-content:space-between; gap:4px; min-width:0 }
.stash > div:nth-of-type(3) { grid-column:1 / -1 }
.stash p { grid-column:1 / -1; margin:0; font-size:13px }
@container (max-width:700px) { .stash { grid-template-columns:minmax(0,1fr) } }
.market { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px 14px; margin-top:16px }
.market a { display:block; padding:12px 16px; background:#1a2436; border:1px solid #2a364d; border-radius:14px }
.market a:hover { background:#2b3a55 }
.market strong { display:block; font-weight:600 }
.market p { grid-column:1 / -1; margin:0; font-size:13px }
@container (max-width:520px) { .market { grid-template-columns:minmax(0,1fr) } }
.picker { display:flex; flex-wrap:wrap; align-items:center; gap:8px 18px; margin-block:22px 16px }
.howto,.howto:hover,.howto[aria-expanded=true] { padding:6px 0; border:0; border-radius:0; background:none; color:#9ccaff; border-bottom:1px dashed currentcolor }
.howto:hover { color:white }
.recipe { margin-bottom:16px; padding:16px 20px; background:#1a2436; border:1px solid #2a364d; border-radius:20px }
.flow { display:flex; align-items:center; gap:clamp(6px,2cqw,18px); color:#93a1ba; font-size:20px }
.flow figure { margin:0; text-align:center; min-width:0 }
.flow img { width:min(64px,13cqw); aspect-ratio:1; object-fit:contain }
.flow figcaption { font-size:12px; color:#93a1ba }
.flow .result img { filter:drop-shadow(0 0 14px #cdd9ee99) }
.flow .result figcaption { color:#fff }
.recipe p { margin-block:10px 2px; color:#eff4ff; font-size:15px }
.segment { display:flex; gap:4px; width:fit-content; max-width:100%; padding:4px; background:#0e1624; border-radius:15px }
.segment button { display:flex; align-items:center; gap:8px; min-width:0; border-color:transparent; background:none; color:#93a1ba }
.segment button[aria-pressed=true] { background:#27344c; color:white; box-shadow:0 1px 6px #0006 }
.segment img { width:26px; height:26px; object-fit:contain }
.summary { display:grid; grid-template-columns:1.25fr repeat(3,minmax(0,1fr)); background:#1a2436; border:1px solid #2a364d; border-radius:20px }
.summary > div { display:flex; flex-direction:column; justify-content:center; gap:4px; padding:18px 20px; min-width:0 }
.summary > div + div { border-left:1px solid #2a364d }
.summary strong { font-size:19px; font-weight:500; line-height:1.3; text-wrap:balance }
.summary .hero { flex-direction:row; justify-content:flex-start; align-items:center; gap:14px }
.hero img { flex:none; width:92px; height:92px; object-fit:contain; filter:drop-shadow(0 0 18px color-mix(in srgb, var(--gem) 60%, transparent)) }
.hero strong { display:block; font-size:24px; color:var(--gem) }
.cards { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px }
@container (max-width:900px) {
  .summary { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .summary > div + div { border-left:0 }
  .summary > div:nth-child(n+3) { border-top:1px solid #2a364d }
  .summary > div:nth-child(even) { border-left:1px solid #2a364d }
  .cards { grid-template-columns:repeat(2,minmax(0,1fr)) }
}
@container (max-width:520px) {
  .summary,.cards { grid-template-columns:minmax(0,1fr) }
  .summary > div:nth-child(n+2) { border-top:1px solid #2a364d; border-left:0 }
  .segment { width:100% }
  .segment button { flex:1; flex-direction:column; gap:2px; padding:6px 2px; font-size:12px }
}
a { color:#9ccaff; font-size:14px; text-decoration:none }
a:hover { color:white }
.jewels > .tools { margin-top:20px; margin-bottom:8px }
.liquids { list-style:none; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr)); gap:10px; margin-block:12px; padding:0 }
.liquids li { display:flex; gap:12px; align-items:center; padding:12px 16px; background:#1a2436; border:1px solid #2a364d; border-radius:16px }
.liquids img { width:36px; height:36px; object-fit:contain }
.liquids span { margin-right:auto; min-width:0 }
.liquids strong { font-weight:500; white-space:nowrap }
aside { margin-block:14px 0; font-size:13px; color:#d5ad62 }
@media(max-width:800px) { .jewels { grid-area:2 / 1 } }
</style>
