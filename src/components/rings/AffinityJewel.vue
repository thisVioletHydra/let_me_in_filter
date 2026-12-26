<template>
  <section class="diamond">
    <div class="wrap page-body">
      <header class="page-head">
        <div><h1>{{ jewelName }}</h1><span>Алмаз · не более одного · {{ selected.length }} из 3 свойств</span></div>
        <button @click="$emit('back')">← Все предметы</button>
      </header>
      <div class="tabs">
        <button :aria-pressed="!top" @click="top = false">Конструктор</button>
        <button :aria-pressed="top" @click="top = true">Топы по билдам</button>
      </div>
      <AffinityTop v-show="top" v-if="opened" :names="names" @choose="choose" />
      <div v-show="!top">
      <div class="import">
        <textarea v-model="raw" aria-label="Текст самоцвета" placeholder="Скопируй самоцвет в игре и вставь сюда · Ctrl / ⌘ + V" rows="2"></textarea>
        <button class="primary" @click="parse(raw)">Разобрать</button>
        <button @click="example">Пример</button>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else class="status" role="status">{{ message }}</p>
      <template v-if="!error">
      <div class="help">Считай надетые вещи с указанным тегом модификатора. Одна вещь даёт один уровень на тег, даже если подходящих модов несколько. Самоцветы и обереги не учитывай. Бонусы суммируются.</div>
      <div class="cards">
        <article v-for="(pool,index) in pools" :key="tiers[index]">
          <label>{{ tiers[index] }} <small>{{ index === 2 ? 'необязательно' : pool.length + ' вариантов' }}</small>
            <select v-model="names[index]" @change="manual">
              <option v-if="index === 2" value="">Без Greater</option>
              <option v-for="item in pool" :key="item.name" :value="item.name">{{ item.name.slice(tiers[index].length + 1) }} · {{ item.tag }}</option>
            </select>
          </label>
          <template v-if="chosen[index]">
            <strong>{{ chosen[index].label }} · {{ chosen[index].tag }}</strong>
            <div class="counter">
              <span>Вещей</span>
              <button v-for="n in maximum(chosen[index].tag) + 1" :key="n" :aria-pressed="counts[chosen[index].tag] === n-1" @click="counts[chosen[index].tag] = n-1">{{ n-1 }}</button>
            </div>
            <ol>
              <li v-for="(effect,level) in chosen[index].effects" :key="level" :class="{active: counts[chosen[index].tag] > level}">
                <b>{{ level+1 }}</b><span>{{ effect }}</span>
              </li>
            </ol>
          </template>
          <p v-else>Третьего свойства нет. Выбери вариант выше, чтобы сравнить его бонусы.</p>
        </article>
      </div>
      <div class="bottom">
        <div><h2>Польза для билда</h2>
          <p>{{ verdict }}</p>
          <p v-if="selected.some(item => item.tag === 'Minion') && selected.some(item => item.name === 'Moderate Subdual Affinity')">Leadership усиливает приспешников. Subdual полезен для физического урона и пригвождения. Если сам не наносишь критические удары по пригвождённым врагам, последний бонус Subdual для тебя бесполезен.</p>
          <button @click="counts = {}">Сбросить счётчики</button>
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
import type { ExchangeRates } from '#market/economy';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { fetchedAt, items, league } from '../../data/uniques.json';
import { jewelName, pools, readJewel, tiers } from '../../studio/rings/affinity.ts';
import { askingPrice } from '../../studio/rings/kulemak-import.ts';
import { marketMatch } from '../../studio/rings/affinity-ranking.ts';

import AffinityTop from './AffinityTop.vue';
import CatalogPrice from '../catalog/CatalogPrice.vue';
import TradeMark from '../shared/TradeMark.vue';

defineProps<{ rates: ExchangeRates | undefined }>();
defineEmits<{ back: [] }>();

const top = ref(false);
const opened = ref(false);
watch(top, visible => {
  if (visible)
    opened.value = true;
});
const raw = ref('');
const error = ref('');
const message = ref('');
const samples = ref('');
const counts = ref<Record<string, number>>({});
const names = ref<string[]>([]);
const base = items.find(item => item.name === jewelName)?.price;
const median = computed(() => askingPrice(samples.value));
const chosen = computed(() => pools.map((pool, index) => pool.find(item => item.name === names.value[index])));
const selected = computed(() => chosen.value.filter(item => item !== undefined));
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

  if (selected.value.some(item => counts.value[item.tag] === undefined))
    return overlap + ' Укажи количество вещей для каждого тега, чтобы увидеть активные бонусы.';

  return overlap + ' Активно бонусов — ' + active + ' из ' + total + '.';
});

function maximum(tag: string) {
  return Math.max(...selected.value.filter(item => item.tag === tag).map(item => item.effects.length));
}

function choose(picks: string[]) {
  manual();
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
.diamond { grid-area:2 / 2 / 3 / -1; overflow:auto; background:radial-gradient(ellipse at top left,#263253,transparent 60%),var(--well); color:var(--text); font-size:14px; line-height:1.5; container-type:inline-size }
.wrap { max-width:1350px; margin:auto; padding:24px clamp(14px,3cqw,40px) }
header,.import,.counter,footer { display:flex; gap:10px; align-items:center; flex-wrap:wrap }
header button { margin-left:auto }
h1,h2,p,ol { margin:0 }
h1 { font-size:clamp(20px,3cqw,28px); color:#ffce95 }
h2 { font-size:17px }
header span,small,.help,p,.counter { color:var(--muted) }
.tabs { display:flex; gap:8px; margin:16px 0 }
.import { margin-top:18px }
button,select,textarea,input { color:var(--text); font:inherit; border:1px solid var(--stroke); background:var(--panel-raised); border-radius:9px; padding:9px 12px; cursor:pointer }
textarea,input { background:var(--card); cursor:text; min-width:0 }
textarea { flex:1 1 340px; resize:vertical }
button:hover,select:hover { border-color:var(--accent) }
.primary,button[aria-pressed=true] { background:#554ddc; border-color:#948cff; color:white }
.status, [role=alert] { margin:8px 0; color:#8ce1cc }
[role=alert] { color:#ffaba5 }
.cards,.bottom { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin:16px 0 }
article,.bottom>div { min-width:0; padding:18px; border-radius:14px; background:var(--panel); border:1px solid var(--line) }
label { display:block; font-size:17px; font-weight:700 }
small { font-size:12px; font-weight:400; margin-left:8px }
select { display:block; width:100%; font-size:14px; margin:9px 0 15px }
strong { color:#ffcf95 }
.counter { gap:5px; margin:12px 0 }
.counter button,b { display:grid; place-items:center; min-width:28px; height:29px; border-radius:7px; padding:0 }
li { list-style:none; display:flex; gap:10px; padding:11px 0; border-top:1px solid var(--line) }
b { background:var(--panel-raised); color:var(--text) }
.active { color:#89e6c9 }
.active b { background:#236254; color:white }
.bottom { grid-template-columns:repeat(2,minmax(0,1fr)) }
.bottom p { margin:8px 0 }
input { max-width:100%; margin-right:10px }
a { color:#b8c7ff }
@container(max-width:960px) { .cards { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@container(max-width:650px) { .cards,.bottom { grid-template-columns:1fr } header button { margin:0 } }
@media(max-width:800px) { .diamond { grid-area:2 / 1 } }
</style>
