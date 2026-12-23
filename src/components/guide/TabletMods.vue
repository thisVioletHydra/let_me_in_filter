<template>
  <section class="tablet-page" aria-labelledby="tablet-mods-title">
    <div class="inner">
      <header>
        <div><small>PATH OF EXILE 2　/　{{ data.patch }}</small><h1 id="tablet-mods-title">Таблички</h1></div>
        <button class="back" @click="emit('back')">← Все предметы</button>
      </header>

      <div class="search-header">
        <h2>Поиск всех связок в тайнике</h2>
        <div class="tabs" role="group" aria-label="Язык клиента">
          <span>Клиент</span>
          <button v-for="lang in languages" :key="lang" :aria-pressed="language === lang" @click="language = lang">{{ lang }}</button>
        </div>
      </div>
      <RegexField class="universal" :value="universalTabletQuery(language)" />
      <p class="meta">Одна строка для всех типов табличек. Поиск охватывает любые значения модов. Для точных процентов используй строку под связкой.</p>
      <h2 class="ranking">Топ связок по цене</h2>
      <TabletOffers :language="language" />

      <h2>Общие моды</h2>
      <p class="meta">Выпадают на любой табличке. Кнопка рядом с английским описанием копирует текст для трейда.</p>
      <div class="columns">
        <div v-for="group in ranked" :key="group.title">
          <h3>{{ group.title }}</h3>
          <ul class="rows">
            <TabletModRow v-for="mod in group.mods" :key="mod.en" :mod="mod" :language="language" :copied="copied === mod.en" @copy="copy" />
          </ul>
        </div>
      </div>
      <details>
        <summary>Остальные общие моды</summary>
        <div class="columns">
          <div v-for="group in others" :key="group.title">
            <h3>{{ group.title }}</h3>
            <ul class="rows">
              <TabletModRow v-for="mod in group.mods" :key="mod.en" :mod="mod" :language="language" :copied="copied === mod.en" @copy="copy" />
            </ul>
          </div>
        </div>
      </details>

      <h2>Особые суффиксы</h2>
      <p class="meta">Выбери тип таблички, чтобы посмотреть его свойства.</p>
      <div class="tabs" role="group" aria-label="Тип таблички">
        <button v-for="item in ownTypes" :key="item" :aria-pressed="selected === item" @click="selected = item">{{ shortName(item) }}</button>
      </div>
      <ul class="rows wide">
        <TabletModRow v-for="mod in data.own[selected]" :key="mod.en" :mod="mod" :language="language" :copied="copied === mod.en" @copy="copy" />
      </ul>

      <h2>Что брать под стратегию</h2>
      <div class="plans">
        <article v-for="m in linked" :key="m.id" class="plan">
          <div class="plan-head"><h3>{{ m.name }}</h3><span class="badge" :class="m.statusValue">{{ m.statusLabel }}</span></div>
          <p>{{ m.take }}</p>
          <small>{{ m.statusText }}</small>
          <button class="link" @click="emit('strategy', m.id)">Маршруты →</button>
        </article>
      </div>

      <details class="sources">
        <summary>Источники и что не проверено</summary>
        <p>{{ data.unverified }}</p>
        <ul>
          <li v-for="source in data.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener">{{ source.title }} ↗</a></li>
        </ul>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { universalTabletQuery } from '../../studio/tablet-offers.ts';

import strategies from '../../data/farm-strategies.json';
import data from '../../data/tablet-mods.json';
import RegexField from '../shared/RegexField.vue';
import TabletModRow from './TabletModRow.vue';
import TabletOffers from './TabletOffers.vue';

const emit = defineEmits<{ back: [], strategy: [id: string] }>();

const statusLabels: Record<string, string> = { works: 'Работает', nerfed: 'Урезано', unknown: 'Не подтверждено' };

const languages = ['EN', 'RU'] as const;
const language = ref<typeof languages[number]>('EN');

const ranked = [{ title: 'Префиксы', mods: data.prefixes }, { title: 'Суффиксы', mods: data.suffixes }];
const others = [{ title: 'Префиксы', mods: data.otherPrefixes }, { title: 'Суффиксы', mods: data.otherSuffixes }];
const ownTypes = Object.keys(data.own) as (keyof typeof data.own)[];
const selected = ref<keyof typeof data.own>('Abyss Tablet');
const copied = ref('');

async function copy(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  copied.value = text;
}

const shortName = (item: string) => data.types.find(type => type.item === item)?.name.replace(/^Табличка | табличка$/u, '') ?? item;

const linked = computed(() => data.types.filter(type => type.mechanic).map(type => {
  const mechanic = strategies.find(m => m.id === type.mechanic);
  const status = mechanic?.status;
  const mods = [...data.prefixes, ...data.suffixes].filter(mod => mod.fits.includes(type.item));

  return {
    id: type.mechanic as string,
    name: mechanic?.name ?? type.name,
    take: mods.map(mod => mod.name.toLowerCase()).join(', '),
    statusValue: status?.value ?? 'unknown',
    statusLabel: statusLabels[status?.value ?? 'unknown'],
    statusText: status?.note ?? '',
  };
}));
</script>

<style scoped>
.tablet-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: radial-gradient(ellipse at top left, #242d48, transparent 55%), var(--well); font-size: 14px; line-height: 1.55; }
.inner { max-width: 1240px; margin: 0 auto; padding: 28px clamp(16px, 4cqw, 56px) 64px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
h1, h2, h3, p, ul { margin: 0; }
h1 { font-size: 28px; }
h2 { margin: 56px 0 8px; font-size: 19px; }
h3 { font-size: 15px; }
.meta { margin: 8px 0 20px; color: #9aa5c0; font-size: 13px; }
.back, .link, .tabs button { cursor: pointer; font: inherit; color: inherit; background: none; border: 1px solid #3a4560; border-radius: 999px; padding: 6px 16px; }
.link:hover, .back:hover, .tabs button:hover { border-color: #8ab4f8; }
.columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px; }
.columns h3 { margin-bottom: 8px; color: #9aa5c0; font-weight: 600; }
.rows { list-style:none; padding:0 }
.search-header { display:flex; align-items:center; flex-wrap:wrap; gap:12px; justify-content:space-between; margin:32px 0 8px }
.universal :deep(code) { overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.ranking { margin-top:28px }
.search-header h2 { margin:0 }
.search-header .tabs { align-items:center; color:#bac9e3 }
.wide { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; }
details { margin-top: 20px; }
summary { cursor: pointer; color: #8ab4f8; margin-bottom: 12px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tabs button[aria-pressed=true] { background: #3b3566; border-color: #8ab4f8; }
.plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-top: 16px; }
.plan { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 20px; border-radius: 16px; background: #1c2338; }
.plan-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
.plan small { color: #9aa5c0; }
.plan .link { margin-top: auto; }
.badge { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; background: #2a3450; }
.badge.works { background: #1e3b2a; color: #8fe0a8; }
.badge.nerfed { background: #40262a; color: #ffa8a8; }
.sources { margin-top: 56px; color: #9aa5c0; font-size: 13px; }
.sources ul { margin-top: 10px; padding-left: 18px; }
.sources a { color: #8ab4f8; }
@container (max-width: 900px) { .plans { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 700px) { .columns, .wide, .plans { grid-template-columns: minmax(0, 1fr); gap: 0 24px; } .plans { gap: 12px; } h2 { margin-top: 40px; } header { align-items: flex-start; } }
@media (max-width: 800px) { .tablet-page { grid-area: 2 / 1; } }
</style>
