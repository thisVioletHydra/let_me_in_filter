<template>
  <section class="tablet-page" aria-labelledby="tablet-mods-title">
    <div class="inner page-body">
      <header class="page-head">
        <div><h1 id="tablet-mods-title">Таблички</h1></div>
        <div class="kinds" role="group" aria-label="Редкость табличек">
          <button :aria-pressed="!unique" @click="unique && (view = '')">Обычные</button>
          <button :aria-pressed="unique" @click="view = 'unique'">Уникальные</button>
        </div>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <template v-if="unique">
        <TabletCopy type="unique" :language="language" @language-change="setLanguage" />
        <TabletUniques :rates="rates" />
      </template>

      <template v-else>
      <div class="pick">
      <div class="types" role="group" aria-label="Тип таблички">
        <button :aria-pressed="type === ''" title="Все таблички" aria-label="Все таблички" @click="view = ''"><LayoutGrid :size="22" /></button>
        <button v-for="entry in data.types" :key="entry.item" :aria-pressed="type === entry.item" :title="entry.item" :aria-label="entry.item" @click="view = shortName(entry.item).toLowerCase()">
          <img :src="icon(entry.item)" alt="" draggable="false">
          <span>{{ shortName(entry.item) }}</span>
        </button>
      </div>
      <TabletCopy :type="type" v-model:whole="whole" :language="language" @language-change="setLanguage" />
      </div>

      <TabletTop :type="type" :whole="whole" />
      <TabletSieve :type="type" />
      <details class="all-mods" :open="offersOpen" @toggle="offersOpen = ($event.currentTarget as HTMLDetailsElement).open">
        <summary>Замеры обычных сочетаний</summary>
        <TabletOffers :item="type" />
      </details>

      <details class="all-mods" :open="modsOpen" @toggle="modsOpen = ($event.currentTarget as HTMLDetailsElement).open">
      <summary>Все моды табличек</summary>
      <h2>Общие моды</h2>
      <div class="columns">
        <div v-for="group in ranked" :key="group.title">
          <h3>{{ group.title }}</h3>
          <ul class="rows">
            <TabletModRow v-for="mod in group.mods" :key="mod.en" :mod="mod" :copied="copied === mod.en" @copy="copy" />
          </ul>
        </div>
      </div>
      <details :open="othersOpen" @toggle="othersOpen = ($event.currentTarget as HTMLDetailsElement).open">
        <summary>Остальные общие моды</summary>
        <div class="columns">
          <div v-for="group in others" :key="group.title">
            <h3>{{ group.title }}</h3>
            <ul class="rows">
              <TabletModRow v-for="mod in group.mods" :key="mod.en" :mod="mod" :copied="copied === mod.en" @copy="copy" />
            </ul>
          </div>
        </div>
      </details>

      <h2>Особые суффиксы</h2>
      <div class="tabs" role="group" aria-label="Особые суффиксы по типу">
        <button v-for="item in ownTypes" :key="item" :aria-pressed="selected === item" @click="selected = item">{{ shortName(item) }}</button>
      </div>
      <ul class="rows wide">
        <TabletModRow v-for="mod in data.own[selected]" :key="mod.en" :mod="mod" :copied="copied === mod.en" @copy="copy" />
      </ul>

      <details class="sources" :open="sourcesOpen" @toggle="sourcesOpen = ($event.currentTarget as HTMLDetailsElement).open">
        <summary>Источники и что не проверено</summary>
        <p>{{ data.unverified }}</p>
        <ul>
          <li v-for="source in data.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener">{{ source.title }} ↗</a></li>
        </ul>
      </details>
      </details>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy.ts';

import { ArrowLeft, LayoutGrid } from 'lucide-vue-next';
import { storeToRefs } from 'pinia';
import { useTabletPreferences } from './tablet-preferences.ts';
import { useGameLanguage } from '#shared/studio/game-language.ts';
import { computed, defineAsyncComponent, ref } from 'vue';

import icons from '#shared/data/extra-icons.json';
import data from './data/tablet-mods.json';
import TabletCopy from './TabletCopy.vue';
import TabletModRow from './TabletModRow.vue';
import TabletOffers from './TabletOffers.vue';
import TabletSieve from './TabletSieve.vue';
import TabletTop from './TabletTop.vue';

// The unique database is heavy, so it loads only when asked for.
const TabletUniques = defineAsyncComponent(() => import('./TabletUniques.vue'));

defineProps<{ rates: ExchangeRates | undefined }>();
const emit = defineEmits<{ back: [] }>();

const ranked = [{ title: 'Префиксы', mods: data.prefixes }, { title: 'Суффиксы', mods: data.suffixes }];
const others = [{ title: 'Префиксы', mods: data.otherPrefixes }, { title: 'Суффиксы', mods: data.otherSuffixes }];
const ownTypes = Object.keys(data.own) as (keyof typeof data.own)[];
const { selected, whole, offersOpen, modsOpen, othersOpen, sourcesOpen } = storeToRefs(useTabletPreferences());
const { language, setLanguage } = useGameLanguage('EN');
// The address names the view: /tablets, /tablets/breach, /tablets/unique.
const view = defineModel<string>({ required: true });
const unique = computed(() => view.value === 'unique');
const type = computed(() => data.types.find(entry => shortName(entry.item).toLowerCase() === view.value)?.item ?? '');
const copied = ref('');

async function copy(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  copied.value = text;
}

const shortName = (item: string) => item.replace(/ Tablet$/u, '');
const icon = (item: string) => import.meta.env.BASE_URL + 'item-icons/' + icons[item as keyof typeof icons];
</script>

<style scoped>
.tablet-page { --card-hover:var(--panel-raised); grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1240px; margin: 0 auto; padding: 20px clamp(16px, 4cqw, 56px) 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
h1, h2, h3, p, ul { margin: 0; }
h1 { font-size: 22px; }
h2 { margin: 40px 0 14px; font-size: 17px; }
h3 { font-size: 15px; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; border-radius: 999px; background: var(--card); }
button:hover { background: var(--card-hover); }
button[aria-pressed=true] { background: var(--accent); color: var(--canvas); }
#app .page-head { margin-bottom: 28px; }
.kinds { display: flex; gap: 4px; margin-right: auto; margin-left: 12px; padding: 4px; border-radius: 999px; background: var(--card); }
.kinds button { padding: 8px 18px; font-weight: 600; }
.kinds button:not([aria-pressed=true]) { background: transparent; }
.back { display: grid; place-items: center; width: 44px; height: 44px; }
.columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.columns h3 { margin-bottom: 12px; color: var(--muted); }
.rows { display: grid; gap: 10px; align-content: start; list-style: none; padding: 0; }
.wide { grid-template-columns: repeat(2, minmax(0, 1fr)); }
details { margin-top: 28px; }
summary { cursor: pointer; color: var(--accent); margin-bottom: 14px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.tabs button { padding: 7px 16px; }
.sources { margin-top: 56px; color: var(--muted); font-size: 13px; }
.sources ul { margin-top: 10px; padding-left: 18px; }
.sources a { color: var(--accent); }
.pick { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 24px; }
.types { display: flex; flex-wrap: wrap; gap: 10px; }
.types button { display: grid; justify-items: center; align-content: center; gap: 4px; width: 92px; min-height: 80px; padding: 8px 4px; border-radius: 22px; font-size: 11.5px; font-weight: 600; }
.types img { width: 34px; height: 40px; object-fit: contain; }
.all-mods { margin-top: 28px; }
@container (max-width: 700px) {
  .columns, .wide { grid-template-columns: minmax(0, 1fr); }
  .types { display: grid; width: 100%; grid-template-columns: repeat(auto-fit, minmax(62px, 1fr)); gap: 6px; }
  .types button { width: 100%; min-height: 70px; padding: 6px 2px; border-radius: 14px; }
  .types img { width: 28px; height: 32px; }
  .page-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
  .page-head .kinds { grid-area: 2 / 1 / 3 / -1; justify-self: start; margin: 0; }
  .page-head .back { grid-area: 1 / 2; }
}
@media (max-width: 800px) { .tablet-page { grid-area: 2 / 1; } }
</style>
