<template>
  <section class="diamond">
    <div class="wrap page-body">
      <header class="page-head"><h1>{{ jewelName }}</h1><button @click="$emit('back')">← Все предметы</button></header>
      <div class="sovereign-hero" :style="{'--hero-art': 'url(' + heroArt + ')'}">
        <svg class="hero-engraving" viewBox="0 0 420 260" fill="none" aria-hidden="true">
          <g stroke="currentColor"><circle cx="245" cy="100" r="92"/><circle cx="245" cy="100" r="76" stroke-dasharray="1 7"/><path d="M245 0v200M145 100h200M174 29l142 142M174 171 316 29" stroke-dasharray="2 5"/>
            <path d="m245 21 67 38 9 80-76 65-76-65 9-80 67-38Z"/><path d="m245 21-31 63 31 120 31-120-31-63ZM178 59l36 25 31 15 31-15 36-25m-143 80 45-55m62 0 45 55M245 99v105"/>
            <path d="M0 239h111l45-42m264 42h-41l-45-42M6 216h95l34-29m279 29h-35l-24-29"/>
          </g>
          <g fill="currentColor"><path d="m245 4 3 8-3 9-3-9Zm-96 93 7 3-7 3-7-3Zm192 0 7 3-7 3-7-3Z"/><circle cx="136" cy="28" r="1.5"/><circle cx="350" cy="163" r="1.5"/><circle cx="392" cy="70" r="2"/><circle cx="101" cy="181" r="2"/></g>
        </svg>
        <div class="hero-main">
          <div class="art-plinth"><img class="jewel-art" :src="jewelArt" alt=""></div>
          <div class="hero-text"><small class="eyebrow">Уникальный самоцвет · Diamond</small><p class="hero-name">Наказ Бледного владыки</p><span>Лимит 1 на персонажа · {{ selected.length }} из 3 свойств</span></div>
        </div>
        <div class="hero-meters">
          <div class="hero-total" aria-live="polite"><Sparkles :size="18"/><div><small>Активно бонусов</small><strong>{{ activeTotal }} / {{ possibleTotal }}</strong></div></div>
          <div class="hero-branches">
            <div v-for="(item,index) in chosen" :key="tiers[index]" :data-tier="tiers[index]" class="hero-branch">
              <Gem :size="15"/><div><small>{{ tiers[index] }}</small><span>{{ item ? Math.min(counts[item.tag] ?? 0,item.effects.length)+' / '+item.effects.length : '—' }}</span><i><em :style="{ width: (item ? Math.min(counts[item.tag] ?? 0,item.effects.length)/item.effects.length*100 : 0)+'%' }"></em></i></div>
            </div>
          </div>
        </div>
        <p class="hero-hint"><Info :size="15"/> 1 надетая вещь с тегом = 1 уровень этого тега.</p>
      </div>
      <div class="tabs" aria-label="Режим самоцвета">
        <button :aria-pressed="!top" @click="top = false"><SlidersHorizontal :size="16" /> Конструктор</button>
        <button :aria-pressed="top" @click="top = true"><Trophy :size="16" /> Топы по билдам</button>
      </div>
      <AffinityTop v-show="top" v-if="opened" :names="names" @choose="choose" />
      <div v-show="!top">
      <section class="import-box">
      <div class="step-title"><ClipboardPaste :size="17" /><h2>1. Вставь самоцвет</h2><button class="example-button" @click="example">Пример</button></div>
      <div class="import">
        <textarea v-model="raw" aria-label="Текст самоцвета" placeholder="Скопируй самоцвет в игре и вставь сюда · Ctrl / ⌘ + V" rows="2"></textarea>
        <button class="primary" @click="parse(raw)">Разобрать</button>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else class="status" role="status">{{ message }}</p>
      </section>
      <template v-if="!error">
      <section id="sovereign-bonuses" class="progress-panel">
        <div class="step-title"><Sparkles :size="17" /><h2>2. Бонусы самоцвета</h2><div class="score" role="status" :aria-label="'Активно бонусов: '+activeTotal+' из '+possibleTotal"><b>{{ activeTotal }}</b> / {{ possibleTotal }}</div></div>
        <div class="track" role="progressbar" aria-label="Активные бонусы" :aria-valuenow="activeTotal" :aria-valuemax="possibleTotal"><span :style="{width: (possibleTotal ? activeTotal/possibleTotal*100 : 0)+'%'}"></span></div>
        <div class="bonus-guide"><p class="summary">{{ verdict }} <span class="translation-hint">Наведи на свойство или коснись его для перевода.</span></p><div class="bonus-links"><a href="#sovereign-variants">Варианты ↓</a><a href="#sovereign-gear">Экипировка ↓</a></div></div>
        <div class="progress-grid">
          <article v-for="(item,index) in chosen" :key="tiers[index]" class="branch" :data-tier="tiers[index]">
          <header><span class="tier-number">{{ index + 1 }}</span><div><small>{{ tiers[index] }}</small><h3 v-if="item">{{ item.name.slice(tiers[index].length+1) }}</h3><h3 v-else>Нет свойства</h3><small v-if="item"><ModTerm :en="item.tag" :ru="item.label" /></small></div><b v-if="item" class="branch-score">{{ Math.min(counts[item.tag] ?? 0,item.effects.length) }}/{{ item.effects.length }}</b></header>
            <ol v-if="item">
              <li v-for="(effect,level) in item.effectsEn" :key="level" :class="{active: (counts[item.tag] ?? 0) > level,next: (counts[item.tag] ?? 0) === level}">
                <span class="level">{{ level+1 }}</span><span><ModTerm :en="effect" :ru="item.effects[level]" /><small v-if="(counts[item.tag] ?? 0) === level">Следующий · ещё 1 вещь с тегом {{ item.tag }}</small></span>
                <CheckCircle2 v-if="(counts[item.tag] ?? 0) > level" :size="15" aria-label="Активен"/><Lock v-else :size="15" aria-label="Заблокирован"/>
              </li>
            </ol><p v-else class="empty">Необязательная ветка Greater.</p>
          </article>
        </div>
      </section>
      <section id="sovereign-variants" class="workbench">
        <div class="step-title"><Gem :size="17" /><h2>3. Изменить свойства самоцвета</h2></div>
        <div class="choices">
          <article v-for="(pool,index) in pools" :key="tiers[index]" class="choice" :data-tier="tiers[index]">
            <label class="tier"><span class="tier-number">{{ index + 1 }}</span>{{ tiers[index] }}<small>{{ index === 2 ? 'необязательно' : pool.length + ' вариантов' }}</small></label>
            <label class="search"><Search :size="15" /><input v-model="queries[index]" :aria-label="'Поиск ' + tiers[index]" placeholder="Название / тег" /></label>
            <select v-model="names[index]" :aria-label="tiers[index]" @change="manual">
              <option v-if="index === 2" value="">Без Greater</option>
              <option v-for="item in filtered(index)" :key="item.name" :value="item.name">{{ item.name.slice(tiers[index].length + 1) }} · {{ item.tag }}</option>
            </select>
            <span v-if="chosen[index]" class="tag"><Tags :size="13" /> <ModTerm :en="chosen[index].tag" :ru="chosen[index].label" /></span>
            <span v-else class="empty">Третье свойство отсутствует</span>
            <small v-if="queries[index] && !matches(index).length" class="empty">Нет совпадений</small>
          </article>
        </div>

      </section>
      <section id="sovereign-gear" class="workbench">
        <div class="step-title gear-title"><ShieldCheck :size="17" /><h2>4. Надетые предметы с тегами</h2><button class="reset" @click="counts = {}">Сбросить</button></div>
        <div class="gear-overview"><span>Активно бонусов</span><strong>{{ activeTotal }} / {{ possibleTotal }}</strong><a href="#sovereign-bonuses">К списку бонусов ↑</a></div>
        <div class="help"><Info :size="17" /><span>Одна надетая вещь с тегом = один уровень этого тега. Несколько подходящих модов на одной вещи уровень не удваивают. Осквернённые модификаторы считаются; вставки усилителей, самоцветы, флаконы и обереги — нет. Общий тег открывает бонусы сразу всех веток. <a href="https://poe2db.tw/ru/Pale_Sovereigns_Demand" target="_blank" rel="noopener">Источник ↗</a></span></div>
        <div class="gear">
          <article v-for="tag in tags" :key="tag" class="gear-row">
            <div class="gear-name"><Tags :size="16"/><strong>{{ tag }}</strong><small>{{ selected.filter(item => item.tag === tag).length }} из {{ selected.length }} веток</small></div>
            <div class="counter" :aria-label="'Предметы с тегом ' + tag">
              <button class="step" :disabled="!counts[tag]" :aria-label="'Уменьшить ' + tag" @click="setCount(tag, (counts[tag] ?? 0)-1)"><Minus :size="16" /></button>
              <span class="number">{{ counts[tag] ?? 0 }} <small>/ {{ maximum(tag) }}</small></span>
              <button class="step" :disabled="(counts[tag] ?? 0) >= maximum(tag)" :aria-label="'Увеличить ' + tag" @click="setCount(tag,(counts[tag] ?? 0)+1)"><Plus :size="16" /></button>
              <div class="ticks">
                <button v-for="n in maximum(tag) + 1" :key="n" :aria-label="tag + ': ' + (n-1)" :aria-pressed="(counts[tag] ?? 0) === n-1" @click="setCount(tag,n-1)">{{ n-1 }}</button>
              </div>
            </div>
          </article>
        </div>
      </section>
      <div class="bottom">
        <div><h2>Польза для билда</h2>
          <p>{{ verdict }}</p>
          <p v-if="selected.some(item => item.tag === 'Minion') && selected.some(item => item.name === 'Moderate Subdual Affinity')">Leadership усиливает приспешников. Subdual полезен для физического урона и пригвождения. Если сам не наносишь критические удары по пригвождённым врагам, последний бонус Subdual для тебя бесполезен.</p>

        </div>
        <div><h2>Цена для продажи</h2>
          <p v-if="match"><strong>Твоя комбинация · {{ match.low }}–{{ match.high }} DIV</strong><br>Медиана {{ match.median }} DIV · объявлений {{ match.count }} · присланная выборка</p>
          <p v-if="base">Все варианты ≈ <CatalogPrice :rates="rates" :divines="base" compact /> · poe.ninja · {{ new Date(fetchedAt).toLocaleDateString('ru') }}</p>
          <a :href="trade" target="_blank" rel="noopener">Найти выбранные свойства на трейде<TradeMark /></a>
          <p>Цена конкретной комбинации зависит от спроса. Сравни варианты с тем же числом свойств и введи минимум три цены в DIV.</p>
          <input v-model="samples" aria-label="Цены аналогов в DIV" placeholder="Например, 8 10 12">
          <strong v-if="median">Медиана объявлений ≈ {{ median.toLocaleString('ru') }} DIV</strong>
        </div>
      </div>
      </template>
      </div>
      <footer><a href="https://poe2db.tw/ru/Pale_Sovereigns_Demand" target="_blank" rel="noopener">PoE2DB · свойства ↗</a>
        <a href="https://lockit.gg/poe2/wiki/unique/pale-sovereigns-demand/" target="_blank" rel="noopener">Как считаются теги ↗</a></footer>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy.ts';

import { CheckCircle2, ClipboardPaste, Gem, Info, Lock, Minus, Plus, Search, ShieldCheck, SlidersHorizontal, Sparkles, Tags, Trophy } from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { fetchedAt, items, league } from '#shared/data/uniques.json';
import { jewelName, pools, readJewel, tiers } from './affinity.ts';
import { askingPrice } from './kulemak-import.ts';
import { marketMatch } from './affinity-ranking.ts';

import AffinityTop from './AffinityTop.vue';
import CatalogPrice from '#shared/components/CatalogPrice.vue';
import TradeMark from '#shared/components/TradeMark.vue';
import ModTerm from '#shared/components/ModTerm.vue';

defineProps<{ rates: ExchangeRates | undefined }>();
defineEmits<{ back: [] }>();

const top = ref(false);
const opened = ref(false);
watch(top, visible => {
  if (visible)
    opened.value = true;
});
const raw = ref('');
const heroArt = `${import.meta.env.BASE_URL}farm-guides/conquer.webp`;
const jewelArt = `${import.meta.env.BASE_URL}unique-icons/2DItems_Jewels_Uniques_ConquerorsDemand.webp`;
const queries = ref(['', '', '']);
const error = ref('');
const message = ref('');
const samples = ref('');
const counts = ref<Record<string, number>>({});
const names = ref<string[]>([]);
const base = items.find(item => item.name === jewelName)?.price;
const median = computed(() => askingPrice(samples.value));
const chosen = computed(() => pools.map((pool, index) => pool.find(item => item.name === names.value[index])));
const selected = computed(() => chosen.value.filter(item => item !== undefined));
const tags = computed(() => [...new Set(selected.value.map(item => item.tag))]);
const possibleTotal = computed(() => selected.value.reduce((sum,item) => sum + item.effects.length,0));
const activeTotal = computed(() => selected.value.reduce((sum,item) => sum + Math.min(counts.value[item.tag] ?? 0,item.effects.length),0));

function matches(index: number) {
  const q = queries.value[index].toLocaleLowerCase().trim();

  return pools[index].filter(item => [item.name,item.tag,item.label].some(value => value.toLocaleLowerCase().includes(q)));
}

function filtered(index: number) {
  const values = matches(index);
  const current = chosen.value[index];

  return current && !values.includes(current) ? [current,...values] : values;
}

function setCount(tag: string, count: number) {
  counts.value[tag] = Math.max(0,Math.min(maximum(tag),count));
}

const match = computed(() => marketMatch(selected.value));
const trade = computed(() => {
  const filters = selected.value.map(item => ({ id: item.stat, disabled: false }));
  const query = { status: { option: 'securable' }, name: jewelName, stats: [{ type: 'and', filters }] };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
});
const verdict = computed(() => {
  const tags = new Set(selected.value.map(item => item.tag));
  const total = selected.value.reduce((sum, item) => sum + item.effects.length, 0);
  const active = selected.value.reduce((sum, item) => sum + Math.min(counts.value[item.tag] ?? 0, item.effects.length), 0);
  const overlap = tags.size < selected.value.length ? 'Один тег открывает бонусы сразу нескольких свойств.' : 'У каждого свойства свой тег.';

  return overlap + ' Активно бонусов — ' + active + ' из ' + total + '.';
});

function maximum(tag: string) {
  return Math.max(...selected.value.filter(item => item.tag === tag).map(item => item.effects.length));
}

function choose(picks: string[]) {
  manual();
  queries.value = ['', '', ''];
  counts.value = {};
  names.value = [picks[0], picks[1], picks[2] ?? ''];
  top.value = false;
  message.value = 'Из рейтинга · проверь, сколько бонусов открывает твоя экипировка';
}

function manual() {
  raw.value = '';
  error.value = '';
  samples.value = '';
  message.value = 'Ручной подбор';
}

function parse(text: string) {
  top.value = false;
  const result = readJewel(text);
  raw.value = text;
  error.value = result.error ?? '';

  if (result.names === undefined)
    return;

  names.value = result.names;
  queries.value = ['', '', ''];
  samples.value = '';
  counts.value = {};
  message.value = 'Свойства распознаны · укажи количество вещей под каждым тегом';
}

function example() {
  parse(jewelName + '\nGrants Lesser Leadership Affinity\nGrants Moderate Subdual Affinity');
  raw.value = '';
  message.value = 'Пример · Leadership + Subdual';
}

function paste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain') ?? '';

  const forJewel = event.target instanceof HTMLTextAreaElement || /Pale Sovereign['’]s Demand/iu.test(text);

  if (event.defaultPrevented || document.querySelector('dialog[open]') || forJewel === false)
    return;

  event.preventDefault();
  parse(text);
}

example();
onMounted(() => window.addEventListener('paste', paste, true));
onBeforeUnmount(() => window.removeEventListener('paste', paste, true));
</script>

<style scoped>
.diamond { grid-area:2 / 2 / 3 / -1; overflow:auto; background:radial-gradient(ellipse at top left,#263253,transparent 55%),var(--well); color:var(--text); font-size:14px; line-height:1.48; container-type:inline-size }
.wrap { max-width:1280px; margin:auto; padding:20px clamp(12px,2.5cqw,32px) }
.page-head { display:flex; align-items:center; gap:12px; flex-wrap:wrap }

.sovereign-hero {
  isolation:isolate; position:relative; overflow:hidden; display:flex; flex-wrap:wrap; align-items:center; gap:8px 18px; padding:14px 20px 12px; border:1px solid #967d7b85; border-radius:15px;
  background:linear-gradient(100deg,#10182afc 0%,#1c1b2dea 45%,#29233788 100%),var(--hero-art) right 40% / cover no-repeat,#191c2c;
  box-shadow:inset 0 0 0 3px #090c1773,inset 0 0 0 4px #b2957330,0 10px 24px #05071333;
}
.sovereign-hero::before { content:''; position:absolute; inset:0; z-index:-1; pointer-events:none; background:radial-gradient(ellipse at 90% 0%,#b2879a2e,transparent 45%),linear-gradient(135deg,transparent 25%,#e4c2d209 26%,transparent 27% 62%,#c1b6de18 63%,transparent 64%); }
.hero-engraving { position:absolute; width:min(52%,440px); height:100%; right:-5%; top:0; z-index:-1; color:#d0b18b; opacity:.19; pointer-events:none; }
.hero-main { display:flex; gap:15px; align-items:center; min-width:0; flex:1 1 320px }
.art-plinth { position:relative; flex:none; display:grid; place-items:center; width:78px; height:78px; border-radius:16px; border:1px solid #dbb88d4a; background:radial-gradient(circle,#77374755,#121729 66%); box-shadow:inset 0 0 12px #bd8c7840 }
.art-plinth::before { content:''; position:absolute; inset:9px; border:1px solid #d4ab8580; transform:rotate(45deg); border-radius:5px; pointer-events:none }
.jewel-art { position:relative; width:68px; height:68px; object-fit:contain; filter:drop-shadow(0 0 13px #c082a47a) }
.hero-name { font-size:clamp(16px,2cqw,21px); font-weight:760; color:#edd5b8; line-height:1.2; margin:3px 0 }
.hero-meters { display:flex; gap:10px; align-items:stretch; margin-top:0; flex:1 1 360px }
.hero-total { display:flex; gap:8px; align-items:center; padding:9px 12px; border:1px solid #83c9ba44; background:#0817208f; border-radius:9px; color:#9bebce; min-width:150px }
.hero-total small { display:block; color:#b9d8d4; font-size:11px }
.hero-total strong { display:block; color:#a7f3d8; font-size:26px; line-height:1.18; font-variant-numeric:tabular-nums }
.hero-branches { flex:1; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px }
.hero-branch { display:flex; gap:6px; align-items:flex-start; color:var(--tier); border:1px solid color-mix(in srgb,var(--tier) 26%,transparent); padding:8px; border-radius:8px; background:#0c1422bd }
.hero-branch svg { margin-top:3px; flex:none }
.hero-branch div { flex:1;min-width:0 }
.hero-branch small { display:block; font-size:10px; color:var(--tier) }
.hero-branch span { display:block; font-size:13px; color:var(--text); font-weight:750; font-variant-numeric:tabular-nums }
.hero-branch i { display:block; height:3px; border-radius:5px; margin-top:4px; background:#7883a12f; overflow:hidden }
.hero-branch em { display:block;height:100%;background:var(--tier);border-radius:5px;transition:width .3s ease }
.hero-hint { flex:1 0 100%; display:flex;gap:6px;align-items:flex-start; margin-top:0; color:#c9bfcc; font-size:12px }
.hero-hint svg { flex:none; color:#d1ac8c; margin-top:2px }
@media(prefers-reduced-motion:no-preference) { .art-plinth { animation:plinth-glow 5s ease-in-out infinite alternate } li.active .level { animation:award .38s ease-out both } }
@keyframes plinth-glow { to { box-shadow:inset 0 0 17px #bf7d895d,0 0 17px #93536b30 } }
@keyframes award { from { transform:scale(.84); box-shadow:0 0 0 4px #9bebce3b } to { transform:scale(1);box-shadow:0 0 0 0 transparent } }

.hero-text { flex:1; min-width:0 }
header button { margin-left:auto }
h1,h2,h3,p,ol { margin:0 }
h1 { font-size:clamp(19px,2.7cqw,27px); color:#ffce95; overflow-wrap:anywhere }
h2 { font-size:15px }
h3 { font-size:13px; color:var(--text); font-weight:750; overflow-wrap:anywhere }
header span,small,.help,p { color:var(--muted) }
.eyebrow { color:#c5a685; font-size:11px; text-transform:uppercase; letter-spacing:.09em }
.tabs,.import,.counter,footer { display:flex; gap:8px; align-items:center; flex-wrap:wrap }
.tabs { margin:14px 0; border-bottom:1px solid var(--line); padding-bottom:10px }
button,select,textarea,input { color:var(--text); font:inherit; border:1px solid var(--stroke); background:var(--panel-raised); border-radius:8px; padding:8px 10px }
button { cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px }
button:hover:not(:disabled),select:hover { border-color:var(--accent) }
button:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible { outline:2px solid var(--accent); outline-offset:2px }
button:disabled { opacity:.4; cursor:default }
textarea,input { background:var(--card); min-width:0 }
textarea { flex:1 1 280px; resize:vertical; font-size:13px }
.primary,button[aria-pressed=true] { background:#5047c3; border-color:#948cff; color:white }
.import-box,.workbench,.progress-panel,.bottom>div { min-width:0; padding:14px; border:1px solid var(--line); border-radius:14px; background:var(--panel); margin-bottom:12px }
.step-title { display:flex; gap:8px; align-items:center; margin-bottom:10px; color:#a9b7e6 }
.step-title h2 { color:var(--text); flex:1; min-width:0 }
.example-button { font-size:12px; padding:5px 10px }
.status,[role=alert] { margin-top:6px; color:#8ce1cc; font-size:12px }
[role=alert] { color:#ffaba5 }
.choices,.progress-grid,.bottom { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px }
.choice,.branch { border:1px solid var(--line); border-radius:10px; padding:11px; min-width:0; background:var(--card) }
[data-tier=Lesser] { --tier:#aab8de }
[data-tier=Moderate] { --tier:#9eb4ff }
[data-tier=Greater] { --tier:#f0ca83 }
.tier { display:flex; gap:7px; align-items:center; font-weight:750; color:var(--tier); font-size:14px; margin-bottom:8px }
.tier small { margin-left:auto; font-weight:450; text-align:right; font-size:10px }
.tier-number { display:grid; flex:none; place-items:center; width:24px; height:24px; border:1px solid color-mix(in srgb,var(--tier) 45%,transparent); color:var(--tier); background:color-mix(in srgb,var(--tier) 9%,transparent); border-radius:7px; font-size:13px }
.search { display:flex; align-items:center; gap:6px; padding:1px 8px; border:1px solid var(--stroke); border-radius:7px; color:var(--muted) }
.search input { width:100%; background:none; border:0; padding:6px 0; font-size:12px }
select { display:block; width:100%; font-size:12px; margin:6px 0; cursor:pointer; min-height:35px }
.tag { display:inline-flex; align-items:center; gap:5px; font-size:12px; color:var(--tier); background:color-mix(in srgb,var(--tier) 8%,transparent); border-radius:6px; padding:4px 6px }
.empty { display:block; color:var(--muted); font-size:12px }
.gear-title { margin-top:0 }
.progress-panel,.workbench { scroll-margin-top:12px }
.reset { font-size:11px; padding:5px 9px }
.help { display:flex; gap:8px; align-items:flex-start; padding:8px 9px; background:var(--well); border-radius:8px; font-size:12px; margin-bottom:10px }
.help svg { flex:none; color:#a3b6ec; margin-top:2px }
.gear-overview { display:flex; flex-wrap:wrap; gap:6px 9px; align-items:center; margin:-3px 0 8px; font-size:12px; color:var(--muted) }
.gear-overview strong { color:#9bebce; font-variant-numeric:tabular-nums }
.gear-overview a { margin-left:auto }
.gear { display:grid; gap:6px }
.gear-row { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:7px; padding:8px 10px; border:1px solid var(--line); border-radius:9px }
.gear-name { display:flex; flex-wrap:wrap; gap:6px; align-items:center; color:#b6c5f4; min-width:0 }
.gear-name small { font-size:11px }
.counter { gap:5px }
.counter .step { width:30px; height:32px; padding:0 }
.number { min-width:37px; text-align:center; font-weight:750; font-variant-numeric:tabular-nums }
.number small { font-size:11px; font-weight:400 }
.ticks { display:flex; gap:3px; flex-wrap:wrap }
.ticks button { padding:0; width:30px; height:30px; font-size:12px; border-radius:6px }
.score { font-size:13px; color:var(--muted); white-space:nowrap }
.score b { font-size:28px; color:#9bebce; line-height:1 }
.track { height:6px; background:var(--well); border-radius:9px; overflow:hidden }
.track span { display:block; height:100%; background:linear-gradient(90deg,#458f9f,#8de1c1); border-radius:9px; transition:width .24s ease }
.bonus-guide { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:5px 10px; margin:6px 0 10px }
.summary { flex:1 1 250px; font-size:12px }
.translation-hint { display:block; color:var(--muted); font-size:11px; margin-top:3px }
.bonus-links { display:flex; flex-wrap:wrap; gap:10px; font-size:12px }
.branch header { display:flex; gap:7px; align-items:center; margin-bottom:6px }
.branch header div { flex:1; min-width:0 }
.branch header small { color:var(--tier); font-size:11px }
.branch-score { color:var(--tier); font-weight:750; font-size:12px }
ol { padding:0; list-style:none }
li { display:grid; grid-template-columns:23px minmax(0,1fr) 15px; align-items:center; gap:6px; padding:7px 0; border-top:1px solid var(--line); font-size:13px; color:var(--text) }
li:not(.active):not(.next) .level,li:not(.active):not(.next) > svg { color:var(--muted) }
li small { display:block; font-size:10px; color:#c4b08f; margin-top:2px }
.level { display:grid; place-items:center; height:22px; background:var(--panel-raised); border-radius:5px; font-size:11px; font-weight:750 }
.active { color:#9bebce }
.active .level { background:#236254; color:white }
.next { color:#e3d1ad }
.next .level { border:1px solid #9e8152; color:#f0ca83 }
.bottom { grid-template-columns:repeat(2,minmax(0,1fr)) }
.bottom p { margin:7px 0; font-size:13px }
.bottom strong { color:#ffcf95 }
input { max-width:100% }
a { color:#b8c7ff }
footer { font-size:12px; gap:12px }
@container(max-width:720px) { .choices,.progress-grid { grid-template-columns:1fr } .branch:not(:has(ol)) { padding:9px 11px } .branch:not(:has(ol)) header { margin-bottom:0 } }
@container(max-width:520px) { .bottom { grid-template-columns:1fr } .sovereign-hero { padding:12px } .hero-main { gap:10px; flex:1 1 100% } .art-plinth {width:52px;height:52px;border-radius:10px} .art-plinth::before {inset:7px} .jewel-art { width:45px;height:45px } .hero-meters { display:grid; gap:6px; margin:0; flex:1 1 100% } .hero-total {justify-content:flex-start; padding:5px 9px; min-width:0} .hero-total div {display:flex;align-items:center;gap:8px} .hero-total strong {font-size:21px} .hero-branch {padding:5px;gap:3px} .hero-branch svg {width:11px} .hero-hint {font-size:11px;margin-top:0} .gear-row { align-items:flex-start } .counter .step,.ticks button { width:34px;height:34px } }
@container(max-width:520px) {
  .hero-main { gap:8px }
  .hero-text > span { font-size:12px }
  .hero-name { font-size:16px }
  .hero-branch i { margin-top:2px }
  .hero-total { padding:4px 8px }
  .sovereign-hero { gap:6px; padding:10px }
  .tabs { margin:10px 0; padding-bottom:8px }
  .import-box { padding:10px }
  .import-box .step-title { margin-bottom:6px }
  .import { flex-wrap:nowrap }
  .import textarea { flex:1 1 0; width:0; min-height:46px; font-size:12px; padding:6px 8px }
  .import .primary { flex:none; padding:8px }
  .progress-panel { padding:10px }
  .bonus-guide { margin:5px 0 8px }
  .branch { padding:9px }
}
@media(max-width:800px) { .diamond { grid-area:2 / 1 } }
@media(prefers-reduced-motion:reduce) { .track span,.hero-branch em { transition:none } }
</style>
