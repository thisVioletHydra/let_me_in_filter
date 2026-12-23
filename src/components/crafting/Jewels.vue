<template>
  <section class="jewels">
    <header>
      <div><small>LOOT STUDIO　/　КРАФТ</small><h1>Diamond Jewels</h1></div>
      <div class="tools">
        <button v-for="lang in languages" :key="lang" :aria-pressed="language === lang" @click="language = lang">{{ lang }}</button>
        <button @click="emit('back')">← Все предметы</button>
      </div>
    </header>
    <nav class="colors" aria-label="Цвет самоцвета">
      <button v-for="entry in jewels" :key="entry.id" :aria-pressed="jewel.id === entry.id" @click="color = entry.id">
        <img :src="base + 'jewels/' + entry.base + '.webp'" alt="" draggable="false">
        <span>{{ language === 'EN' ? entry.base : entry.ru }}</span>
      </button>
    </nav>
    <p>{{ jewel.who }}</p>

    <h2>Магические: 1 префикс + 1 суффикс</h2>
    <CraftSieve :data="jewel.magic" :language="language" />
    <h2>Редкие: 2 префикса + 2 суффикса</h2>
    <CraftSieve :data="jewel.rare" :language="language" />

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
import { local } from './material-name.ts';

import CraftSieve from './CraftSieve.vue';
import CraftTree from './CraftTree.vue';

const { market, league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const color = defineModel<string>({ default: '' });
const base = import.meta.env.BASE_URL;
const languages = ['EN', 'RU'] as const;
const language = ref<ClientLanguage>('EN');
const jewel = computed(() => jewels.find(entry => entry.id === color.value) ?? jewels[0]);
const common: Liquid[] = [
  { name: 'Potent Liquid Ferocity', mod: ['(40–60)% increased Effect of Prefixes / Suffixes', '(40–60)% усиление префиксов или суффиксов'] },
  { name: 'Potent Liquid Contempt', mod: ['+1 Prefix or Suffix Modifier allowed', '+1 место под префикс или суффикс'] },
];

function money(name: string): string {
  const quote = (item: string) => market?.quotes.find(row => row.name === item)?.divines;
  const value = quote(name);
  if (value === undefined) return 'цены нет';

  const exalted = quote('Exalted Orb');
  if (value >= 0.5 || !exalted) return '≈ ' + value.toLocaleString('ru', { maximumFractionDigits: 2 }) + ' Div';

  return '≈ ' + Math.round(value / exalted).toLocaleString('ru') + ' Ex';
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

  return 'https://' + (language.value === 'EN' ? 'www' : 'ru') + '.pathofexile.com/trade2/search/poe2/'
    + encodeURIComponent(league) + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
</script>

<style scoped>
.jewels { grid-area:2 / 2 / 3 / -1; min-width:0; overflow:auto; padding:clamp(14px,2vw,28px); color:#eff4ff; background:#131c2c; line-height:1.5; font-size:15px }
header,.tools,.colors { display:flex; flex-wrap:wrap; gap:10px; align-items:center }
header { justify-content:space-between }
h1,h2,p { margin:0 }
h1 { font-size:clamp(24px,3vw,33px) }
h2 { margin:26px 0 12px; font-size:21px }
p { margin:6px 0; color:#c6d2e6 }
small { display:block; font-size:13px; color:#adbed5 }
button { display:flex; gap:8px; align-items:center; border:1px solid #374760; background:#1b293d; color:#dceaff; padding:7px 12px; border-radius:10px; font:inherit; font-size:14px; cursor:pointer }
button:hover,button[aria-pressed=true] { background:#31435e; border-color:#83bdfc }
.colors { margin:16px 0 8px }
.colors img { width:34px; height:34px; object-fit:contain }
a { color:#9ccaff; font-size:14px; text-decoration:none }
a:hover { color:white }
.tools { margin:18px 0 8px }
.liquids { list-style:none; margin:10px 0; padding:0; max-width:760px }
.liquids li { display:flex; gap:12px; align-items:center; padding:8px 0; border-top:1px solid #2a3950 }
.liquids img { width:36px; height:36px; object-fit:contain }
.liquids span { margin-right:auto; min-width:0 }
.liquids strong { color:#ffd398; white-space:nowrap }
aside { max-width:760px; padding:12px 16px; border-radius:12px; background:#312b2a; color:#ffca85 }
@media(max-width:800px) { .jewels { grid-area:2 / 1 } }
</style>
