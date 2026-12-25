<template>
  <section class="tablet-page" aria-labelledby="tablet-mods-title">
    <div class="inner page-body">
      <header class="page-head">
        <div><h1 id="tablet-mods-title">Таблички</h1></div>
        <nav class="views" aria-label="Раздел табличек">
          <button v-for="entry in views" :key="entry.id" :aria-pressed="view === entry.id" @click="view = entry.id">
            <component :is="entry.icon" :size="18" />{{ entry.label }}
          </button>
        </nav>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <TabletOffers v-if="view === 'prices'" />

      <template v-if="view === 'farm'">
      <TabletGuide />

      <h2>Что брать под стратегию</h2>
      <div class="plans">
        <article v-for="m in linked" :key="m.id" class="plan">
          <div class="plan-head"><h3>{{ m.name }}</h3><span class="badge" :class="m.statusValue" :title="m.statusText">{{ m.statusLabel }}</span></div>
          <ul>
            <li v-for="mod in m.take" :key="mod.en"><component :is="statIcon(mod.en)" :size="16" aria-hidden="true" /><ModTerm :en="statName(mod.en)" :ru="mod.name" /></li>
          </ul>
          <button class="link" @click="emit('strategy', m.id)">Маршруты <ArrowRight :size="15" /></button>
        </article>
      </div>
      </template>

      <template v-if="view === 'mods'">
      <h2>Общие моды</h2>
      <div class="columns">
        <div v-for="group in ranked" :key="group.title">
          <h3>{{ group.title }}</h3>
          <ul class="rows">
            <TabletModRow v-for="mod in group.mods" :key="mod.en" :mod="mod" :copied="copied === mod.en" @copy="copy" />
          </ul>
        </div>
      </div>
      <details>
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
      <div class="tabs" role="group" aria-label="Тип таблички">
        <button v-for="item in ownTypes" :key="item" :aria-pressed="selected === item" @click="selected = item">{{ shortName(item) }}</button>
      </div>
      <ul class="rows wide">
        <TabletModRow v-for="mod in data.own[selected]" :key="mod.en" :mod="mod" :copied="copied === mod.en" @copy="copy" />
      </ul>

      <details class="sources">
        <summary>Источники и что не проверено</summary>
        <p>{{ data.unverified }}</p>
        <ul>
          <li v-for="source in data.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener">{{ source.title }} ↗</a></li>
        </ul>
      </details>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, ArrowRight, Coins, ListChecks, Map as MapIcon } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { statIcon } from './stat-icon.ts';
import { statName } from './stat-name.ts';

import strategies from '../../data/farm-strategies.json';
import data from '../../data/tablet-mods.json';
import ModTerm from '../shared/ModTerm.vue';
import TabletGuide from './TabletGuide.vue';
import TabletModRow from './TabletModRow.vue';
import TabletOffers from './TabletOffers.vue';

const emit = defineEmits<{ back: [], strategy: [id: string] }>();

const statusLabels: Record<string, string> = { works: 'Работает', nerfed: 'Урезано', unknown: 'Не подтверждено' };

const views = [{ id: 'prices', label: 'Цены', icon: Coins }, { id: 'farm', label: 'Фарм', icon: MapIcon }, { id: 'mods', label: 'Моды', icon: ListChecks }];
const view = ref('prices');
const ranked = [{ title: 'Префиксы', mods: data.prefixes }, { title: 'Суффиксы', mods: data.suffixes }];
const others = [{ title: 'Префиксы', mods: data.otherPrefixes }, { title: 'Суффиксы', mods: data.otherSuffixes }];
const ownTypes = Object.keys(data.own) as (keyof typeof data.own)[];
const selected = ref<keyof typeof data.own>('Abyss Tablet');
const copied = ref('');

async function copy(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  copied.value = text;
}

const shortName = (item: string) => item.replace(/ Tablet$/u, '');

const linked = computed(() => data.types.filter(type => type.mechanic).map(type => {
  const mechanic = strategies.find(m => m.id === type.mechanic);
  const status = mechanic?.status;
  const mods = [...data.prefixes, ...data.suffixes].filter(mod => mod.fits.includes(type.item));

  return {
    id: type.mechanic as string,
    name: mechanic?.name ?? type.name,
    take: mods,
    statusValue: status?.value ?? 'unknown',
    statusLabel: statusLabels[status?.value ?? 'unknown'],
    statusText: status?.note ?? '',
  };
}));
</script>

<style scoped>
.tablet-page { --card:#1b2438; --card-hover:#26314b; grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.55; }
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
.views { display: flex; gap: 4px; margin-right: auto; margin-left: 12px; padding: 4px; border-radius: 999px; background: var(--card); }
.views button { display: flex; align-items: center; gap: 8px; padding: 8px 18px; font-weight: 600; }
.views button:not([aria-pressed=true]) { background: transparent; }
.back { display: grid; place-items: center; width: 44px; height: 44px; }
.columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.columns h3 { margin-bottom: 12px; color: var(--muted); }
.rows { display: grid; gap: 10px; align-content: start; list-style: none; padding: 0; }
.wide { grid-template-columns: repeat(2, minmax(0, 1fr)); }
details { margin-top: 28px; }
summary { cursor: pointer; color: var(--accent); margin-bottom: 14px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.tabs button { padding: 7px 16px; }
.plans { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 20px; }
.plan { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding: 22px; border-radius: 26px; background: var(--card); }
.plan-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
.plan ul { display: grid; gap: 8px; padding: 0; list-style: none; font-size: 12.5px; color: var(--muted); }
.plan li { display: flex; align-items: center; gap: 10px; }
.plan li svg { flex: none; color: var(--accent); }
.link { display: flex; align-items: center; gap: 6px; margin-top: auto; padding: 7px 16px; }
.plan .link { background: #ffffff0f; }
.badge { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; background: #2a3450; }
.badge.works { background: #1e3b2a; color: #8fe0a8; }
.badge.nerfed { background: #40262a; color: #ffa8a8; }
.sources { margin-top: 56px; color: var(--muted); font-size: 13px; }
.sources ul { margin-top: 10px; padding-left: 18px; }
.sources a { color: var(--accent); }
@container (max-width: 700px) { .columns, .wide { grid-template-columns: minmax(0, 1fr); } .views { order: 3; margin: 0; } }
@media (max-width: 800px) { .tablet-page { grid-area: 2 / 1; } }
</style>
