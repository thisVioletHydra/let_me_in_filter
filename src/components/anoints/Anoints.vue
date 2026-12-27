<template>
  <section class="anoint-page" aria-labelledby="anoint-title">
    <div class="inner">
      <header class="page-head">
        <h1 id="anoint-title">Смазка амулетов</h1>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <div ref="bench" class="bench">
        <div class="altar">
          <svg class="tree" viewBox="0 0 400 420" preserveAspectRatio="none" aria-hidden="true">
            <!-- Шум мнёт ровные линии в кору. -->
            <filter id="anoint-bark" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.05 0.035" numOctaves="3" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="30" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <g filter="url(#anoint-bark)">
              <g v-for="layer in ['wood', 'grain']" :key="layer" :class="layer">
                <path v-for="(root, index) in roots" :key="index" :d="root[0]" :stroke-width="layer === 'wood' ? root[1] : root[1] / 5" />
              </g>
              <path class="blood" d="M92 196C130 215 160 200 182 232M308 196C268 218 244 202 218 236M180 150C200 170 210 168 224 150" />
            </g>
          </svg>
          <p class="plate" lang="en">Instilling</p>
          <div class="slots">
            <button
              v-for="(index, slot) in mix" :key="slot" class="slot" :class="{ filled: index >= 0 }"
              :aria-label="index >= 0 ? `Убрать ${emotions[index].name}` : `Пустое гнездо ${slot + 1}`"
              :data-peek="index >= 0 ? emotions[index].name : undefined"
              @click="put(slot, -1)" @dragover.prevent @drop.prevent="drop($event, slot)"
            >
              <img v-if="index >= 0" :src="anointIcon(emotions[index].icon)" alt="" draggable="false">
              <Droplet v-else :size="26" />
            </button>
          </div>
          <button class="amulet" :aria-expanded="choosing" aria-label="Выбрать амулет" :data-peek="amulet.name" :data-peek-unique="amulet.base ? '' : undefined" @click="choosing = !choosing">
            <img :src="anointIcon(amulet.icon)" alt="" draggable="false">
          </button>
          <p class="amulet-name"><ModTerm :en="amulet.name" :ru="amulet.ru" /></p>
        </div>

        <div class="side">
          <ul class="emotions" aria-label="Жидкие эмоции: нажми или перетащи в гнездо">
            <li v-for="(emotion, index) in emotions" :key="emotion.name">
              <button draggable="true" :aria-label="emotion.name" :data-peek="emotion.name" :disabled="!mix.includes(-1)" @click="put(mix.indexOf(-1), index)" @dragstart="$event.dataTransfer?.setData('text/plain', String(index))">
                <img :src="anointIcon(emotion.icon)" alt="" draggable="false">
                <span>{{ emotion.name.replace('Liquid ', '') }}</span>
                <CatalogPrice compact :divines="prices.get(emotion.name)" :rates="rates" />
              </button>
            </li>
          </ul>

          <div class="result" aria-live="polite">
            <template v-if="result">
              <img :src="anointIcon(result.icon)" alt="" width="56" height="56">
              <div>
                <h2>Allocates <ModTerm :en="result.name" :ru="result.ru" /></h2>
                <p v-for="(stat, line) in result.stats" :key="line"><ModTerm :en="stat" :ru="result.statsRu[line] ?? ''" /></p>
                <p class="cost">Эмоции: <CatalogPrice :divines="cost(result.mix)" :rates="rates" /></p>
              </div>
            </template>
            <p v-else class="hint">{{ mix.includes(-1) ? 'Положи три эмоции или выбери свойство в списке ниже' : 'Такая смесь ничего не даёт' }}</p>
            <button v-if="mix.some(index => index >= 0)" class="clear" @click="mix = [-1, -1, -1]"><RotateCcw :size="15" /> Очистить</button>
          </div>
        </div>
      </div>

      <div v-if="choosing" class="chooser">
        <button v-for="entry in amulets" :key="entry.name" :aria-pressed="entry === amulet" :data-peek="entry.name" :data-peek-unique="entry.base ? '' : undefined" @click="amulet = entry; choosing = false">
          <img :src="anointIcon(entry.icon)" alt="" width="44" height="44" loading="lazy">
          <span>{{ entry.name }}</span>
        </button>
      </div>

      <label class="search">
        <Search :size="22" />
        <input v-model="query" type="search" placeholder="Свойство, эффект или эмоция…" aria-label="Поиск смазки">
        <small aria-live="polite">{{ found.length }}</small>
      </label>

      <ul class="list">
        <li v-for="passive in found.slice(0, limit)" :key="passive.name + passive.mix" :class="{ chosen: passive === result }" @click="take(passive)">
          <img :src="anointIcon(passive.icon)" alt="" width="40" height="40" loading="lazy">
          <div class="text">
            <b><ModTerm :en="passive.name" :ru="passive.ru" /></b>
            <p v-for="(stat, line) in passive.stats" :key="line"><ModTerm :en="stat" :ru="passive.statsRu[line] ?? ''" /></p>
          </div>
          <button class="mix" :aria-label="`Положить в гнёзда: ${passive.name}`">
            <img v-for="(index, slot) in passive.mix" :key="slot" :src="anointIcon(emotions[index].icon)" :alt="emotions[index].name" :data-peek="emotions[index].name" width="34" height="34" loading="lazy">
          </button>
          <CatalogPrice class="price" :divines="cost(passive.mix)" :rates="rates" />
        </li>
      </ul>
      <button v-if="found.length > limit" class="more" @click="limit += 60">Показать ещё</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { Market } from '#market/snapshot';
import type { Mix, Passive } from '../../studio/guides/anoints.ts';

import { ArrowLeft, Droplet, RotateCcw, Search } from 'lucide-vue-next';
import { computed, ref, useTemplateRef, watch } from 'vue';

import { amulets, anointIcon, emotions, findPassives, instilled } from '../../studio/guides/anoints.ts';
import CatalogPrice from '../catalog/CatalogPrice.vue';
import ModTerm from '../shared/ModTerm.vue';

const props = defineProps<{ market: Market | undefined, rates: ExchangeRates | undefined }>();
const emit = defineEmits<{ back: [] }>();

const mix = ref<Mix>([-1, -1, -1]);
const amulet = ref(amulets.find((entry) => entry.name === 'Stellar Amulet') ?? amulets[0]);
const choosing = ref(false);
const query = ref('');
const limit = ref(60);
const bench = useTemplateRef<HTMLElement>('bench');
const result = computed(() => instilled(mix.value));
const found = computed(() => findPassives(query.value));
watch(query, () => limit.value = 60);

const prices = computed(() => new Map(props.market?.quotes.map((quote) => [quote.name, quote.divines])));

// Unknown if any of the three has no quote.
function cost(indexes: number[]): number | undefined {
  let sum = 0;
  for (const index of indexes) {
    const price = prices.value.get(emotions[index].name);
    if (price === undefined)
      return undefined;

    sum += price;
  }

  return sum;
}

function put(slot: number, index: number): void {
  if (slot < 0)
    return;

  const next: Mix = [...mix.value];
  next[slot] = index;
  mix.value = next;
}

function drop(event: DragEvent, slot: number): void {
  const data = event.dataTransfer?.getData('text/plain');
  if (data && emotions[Number(data)])
    put(slot, Number(data));
}

function take(passive: Passive): void {
  mix.value = [...passive.mix] as Mix;
  bench.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Gnarled branches behind the slots: path and thickness.
const roots: [string, number][] = [
  ['M200 420C190 330 215 270 200 200S185 90 200 40', 70],
  ['M190 410C130 380 90 400 0 415', 24],
  ['M210 410C270 375 320 405 400 412', 24],
  ['M190 340C120 320 140 230 66 196S30 120 12 96', 18],
  ['M210 340C280 320 262 232 336 194S368 118 390 90', 18],
  ['M195 190C150 150 100 160 70 100S60 50 30 36', 14],
  ['M205 190C250 150 298 158 330 100S345 48 372 30', 14],
  ['M198 90C170 60 130 70 112 24', 9],
  ['M202 90C232 58 270 70 290 20', 9],
  ['M150 300C100 290 70 320 24 300', 8],
  ['M250 300C300 292 332 322 378 296', 8],
];
</script>

<style scoped>
.anoint-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.5; }
.inner { max-width: 1180px; margin: 0 auto; padding: 24px clamp(16px, 4cqw, 48px) 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
#app .page-head { margin-bottom: 18px; }
h1 { margin: 0; font-size: 26px; letter-spacing: -.5px; }
h2 { margin: 0 0 6px; font-size: 18px; }
p { margin: 0; }
ul { margin: 0; padding: 0; list-style: none; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; border-radius: 12px; background: var(--card); }
button:hover:not(:disabled) { background: var(--panel-raised); }
.back { display: grid; place-items: center; width: 44px; height: 44px; }

.bench { display: grid; grid-template-columns: 400px minmax(0, 1fr); gap: 16px; align-items: start; }
/* Окно как в игре: свои цвета, это не тема сайта. */
.altar { position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: center; overflow: hidden; padding: 16px 16px 14px; border: 1px solid #5a4a35; border-radius: 16px; background: radial-gradient(120% 80% at 50% 45%, #2b1a14, #0f0b09 75%); }
.tree { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; fill: none; stroke-linecap: round; }
.wood { stroke: #3d3029; filter: drop-shadow(0 4px 0 #0a0706); }
.grain { stroke: #665145; stroke-dasharray: 26 9 7 12; }
.blood { stroke: #6e1418; stroke-width: 9; opacity: .8; }
.plate { min-width: 70%; padding: 4px 24px; border: 2px solid #8a744a; border-radius: 6px; background: linear-gradient(#f1ddb0, #b99a62); color: #2a1c0c; font: 600 22px/1.4 Georgia, serif; font-variant: small-caps; letter-spacing: 1px; text-align: center; box-shadow: 0 4px 14px #000a; }
.slots { display: flex; gap: clamp(14px, 6cqw, 36px); margin: 46px 0 26px; }
.slot, .amulet { display: grid; place-items: center; border: 2px solid #7d6a4a; border-radius: 8px; background: linear-gradient(#1b1512, #0c0a09); box-shadow: inset 0 0 18px #000, 0 4px 12px #000b; }
.altar button:hover:not(:disabled) { border-color: #d9bd83; background: #221a15; }
.slot { width: 84px; height: 84px; color: #5c5048; }
.slot:nth-child(2) { translate: 0 -22px; }
.slot.filled { border-color: #c4a56b; }
.slot img { width: 68px; height: 68px; object-fit: contain; }
.amulet { width: 150px; height: 190px; }
.amulet img { width: 110px; height: 110px; object-fit: contain; }
.amulet-name { margin-top: 8px; padding: 2px 10px; border-radius: 6px; background: #0b0807cc; color: #e9d9b4; font-weight: 600; }

.side { display: grid; gap: 12px; min-width: 0; }
.emotions { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
.emotions button { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 100%; height: 100%; padding: 8px 4px; border: 1px solid var(--stroke); font-size: 12px; line-height: 1.25; text-align: center; }
.emotions button:disabled { cursor: default; opacity: .55; }
.emotions img { width: 44px; height: 44px; }
.emotions span { flex: 1; }
.result { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 14px; min-height: 108px; padding: 16px 18px; border: 1px solid var(--stroke); border-radius: 18px; background: var(--card); }
.result > div { flex: 1; min-width: 200px; }
.result > img { border-radius: 50%; }
.cost { display: flex; gap: 6px; margin-top: 8px; color: var(--muted); }
.hint { flex: 1; align-self: center; color: var(--muted); }
.clear { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: var(--panel-raised); font-size: 13px; }

.chooser { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; max-height: 340px; overflow: auto; margin-top: 12px; padding: 12px; border: 1px solid var(--stroke); border-radius: 18px; background: var(--card); }
.chooser button { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 4px; font-size: 12px; line-height: 1.25; }
.chooser button[aria-pressed=true] { background: var(--accent-wash); }
.chooser img { object-fit: contain; }

.search { position: sticky; z-index: 2; top: 0; display: flex; align-items: center; gap: 12px; margin: 18px 0 12px; padding: 0 18px; border: 2px solid var(--accent-solid); border-radius: 16px; background: var(--card); box-shadow: 0 10px 24px var(--well); }
.search input { flex: 1; min-width: 0; height: 54px; border: 0; outline: 0; background: none; color: var(--text); font: inherit; font-size: 17px; }
.search svg { flex: none; color: var(--accent); }
.search small { color: var(--muted); }

.list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.list li { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-content: center; align-items: center; gap: 4px 12px; padding: 10px 14px; border: 1px solid var(--stroke); border-radius: 14px; background: var(--card); cursor: pointer; }
.list li:hover { background: var(--panel-raised); }
.list li.chosen { border-color: var(--accent); }
.list li > img, .text { grid-row: 1 / 3; }
.list li > img { border-radius: 50%; }
.text p { color: var(--muted); font-size: 13px; white-space: pre-line; }
.mix { display: flex; gap: 4px; padding: 4px; background: transparent; }
.mix, .price { grid-column: 3; justify-self: end; }
.more { display: block; margin: 12px auto 0; padding: 10px 22px; border: 1px solid var(--stroke); }

@container (max-width: 820px) {
  .bench { grid-template-columns: minmax(0, 1fr); }
  .altar { width: min(100%, 420px); margin: 0 auto; }
  .emotions { grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 6px; }
  .emotions button { font-size: 11px; }
  .list { grid-template-columns: minmax(0, 1fr); }
  .list li > img, .text { grid-row: auto; }
  .text { grid-column: 2 / -1; }
  .mix { grid-column: 2; justify-self: start; }
}
@media (max-width: 800px) { .anoint-page { grid-area: 2 / 1; } }
</style>
