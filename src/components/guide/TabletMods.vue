<template>
  <section class="tablet-page" aria-labelledby="tablet-mods-title">
    <header>
      <div><small>PATH OF EXILE 2　/　{{ data.patch }}</small><h1 id="tablet-mods-title">Таблички</h1></div>
      <button class="back" @click="emit('back')">← Все предметы</button>
    </header>
    <p class="meta">Данные на {{ data.updated }} · {{ data.note }}</p>

    <h2>Типы табличек и цены</h2>
    <div class="tb-grid">
      <article v-for="type in types" :key="type.item" class="tb-card">
        <div class="tb-top">
          <img :src="type.icon" alt="" draggable="false">
          <div>
            <h3><ItemText v-if="referenced.has(type.item)" :text="'[[' + type.name + ']]'" /><template v-else>{{ type.name }}</template></h3>
            <p>{{ type.use }}</p>
          </div>
        </div>
        <button class="copy" :title="'Скопировать название для трейда'" @click="copy(type.item)"><code>{{ type.item }}</code><span role="status">{{ copied === type.item ? 'Скопировано' : 'Копировать' }}</span></button>
        <div class="tb-price"><strong>{{ type.price }}</strong><span v-if="type.divNote">{{ type.divNote }}</span></div>
        <button v-if="type.mechanic" class="link" @click="emit('strategy', type.mechanic)">Стратегия фарма → {{ strategyName(type.mechanic) }}</button>
        <span v-else class="link muted">Стратегии в каталоге нет</span>
      </article>
    </div>

    <h2>Префиксы и суффиксы</h2>
    <p class="meta">Эти префиксы и суффиксы бывают на любой табличке. Ранг — моя оценка для фарма. Кнопка копирует английский текст для поиска на трейде.</p>
    <div class="columns">
      <div>
        <h3>Префиксы</h3>
        <ol class="mods">
          <li v-for="mod in data.prefixes" :key="mod.name" :class="'rank-' + mod.rank">
            <span class="rank">{{ mod.rank }}</span>
            <div><strong>{{ mod.name }}</strong> <span class="roll">{{ mod.roll }}</span><p>{{ mod.why }}</p><button class="copy" @click="copy(mod.en)"><code>{{ mod.en }}</code><span role="status">{{ copied === mod.en ? 'Скопировано' : 'Копировать' }}</span></button><small>Мой выбор для: {{ mod.fits.map(ruName).join(', ') }}</small></div>
          </li>
        </ol>
      </div>
      <div>
        <h3>Суффиксы</h3>
        <ol class="mods">
          <li v-for="mod in data.suffixes" :key="mod.name" :class="'rank-' + Math.min(mod.rank, 5)">
            <span class="rank">{{ mod.rank }}</span>
            <div><strong>{{ mod.name }}</strong> <span class="roll">{{ mod.roll }}</span><p>{{ mod.why }}</p><button class="copy" @click="copy(mod.en)"><code>{{ mod.en }}</code><span role="status">{{ copied === mod.en ? 'Скопировано' : 'Копировать' }}</span></button><small>Мой выбор для: {{ mod.fits.map(ruName).join(', ') }}</small></div>
          </li>
        </ol>
      </div>
    </div>

    <details class="more">
      <summary>Остальные общие моды</summary>
      <div class="columns">
        <div v-for="group in others" :key="group.title">
          <h3>{{ group.title }}</h3>
          <ul class="plain">
            <li v-for="mod in group.mods" :key="mod.en"><span>{{ mod.ru }} <b class="roll">{{ mod.roll }}</b></span><button class="copy" @click="copy(mod.en)"><code>{{ mod.en }}</code><span role="status">{{ copied === mod.en ? 'Скопировано' : 'Копировать' }}</span></button></li>
          </ul>
        </div>
      </div>
    </details>

    <h2>Свои суффиксы каждой таблички</h2>
    <p class="meta">Выпадают только на этом типе. У Храма и Облучённой своих модов в базе нет.</p>
    <div class="tabs" role="group" aria-label="Тип таблички">
      <button v-for="item in ownTypes" :key="item" :aria-pressed="selected === item" @click="selected = item">{{ ruName(item) }}</button>
    </div>
    <ul class="plain own">
      <li v-for="mod in ownMods" :key="mod.en"><span>{{ mod.ru }} <b class="roll">{{ mod.roll }}</b></span><button class="copy" @click="copy(mod.en)"><code>{{ mod.en }}</code><span role="status">{{ copied === mod.en ? 'Скопировано' : 'Копировать' }}</span></button></li>
    </ul>

    <h2>Связь со стратегиями</h2>
    <div class="tb-grid">
      <article v-for="m in linked" :key="m.id" class="tb-card">
        <h3>{{ m.name }}</h3>
        <p>Табличка: {{ m.tablet }}</p>
        <p>Мой выбор: {{ m.take }}</p>
        <span class="badge" :class="m.statusValue">{{ m.statusLabel }}</span>
        <p class="status">{{ m.statusText }}</p>
        <button class="link" @click="emit('strategy', m.id)">Открыть маршруты →</button>
      </article>
    </div>

    <details class="sources">
      <summary>Источники и что не проверено</summary>
      <ul>
        <li v-for="source in data.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener">{{ source.title }} ↗</a></li>
      </ul>
      <p>{{ data.unverified }}</p>
    </details>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { computed, ref } from 'vue';

import data from '../../data/tablet-mods.json';
import ItemText from '../shared/ItemText.vue';
import strategies from '../../data/farm-strategies.json';

const props = defineProps<{ rates?: ExchangeRates }>();
const emit = defineEmits<{ back: [], strategy: [id: string] }>();

const base = import.meta.env.BASE_URL;
const referenced = new Set(['Abyss Tablet', 'Breach Tablet', 'Delirium Tablet', 'Expedition Tablet', 'Ritual Tablet', 'Temple Tablet']);
const tabletArt = (name: string) => base + 'unique-icons/2DItems_Currency_PrecursorTablets_PrecursorTablet' + name + '.webp';
const icons: Record<string, string> = {
  'Overseer Tablet': tabletArt('OverseerUnique1'),
  'Delirium Tablet': tabletArt('DeliriumUnique1'),
  'Ritual Tablet': tabletArt('RitualUnique1'),
  'Abyss Tablet': tabletArt('AbyssUnique1'),
  'Irradiated Tablet': tabletArt('GenericUnique1'),
  'Breach Tablet': tabletArt('BreachUnique1'),
  'Temple Tablet': base + 'farm-guides/temple.webp',
  'Expedition Tablet': base + 'farm-guides/expedition.webp',
};
const statusLabels: Record<string, string> = { works: 'Работает в 1.0', nerfed: 'Урезано в 1.0', unknown: 'Не подтверждено' };

const types = computed(() => data.types.map(type => {
  const exalted = type.divine < 1 ? props.rates?.Exalted : undefined;
  const price = exalted ? Math.round(type.divine / exalted) + ' Ex' : type.divine.toFixed(2) + ' Div';
  return { ...type, icon: icons[type.item], price, divNote: exalted ? '≈ ' + type.divine + ' Div' : '' };
}));

const ownTypes = Object.keys(data.own) as (keyof typeof data.own)[];
const selected = ref<keyof typeof data.own>('Abyss Tablet');
const ownMods = computed(() => data.own[selected.value]);
const others = [{ title: 'Префиксы', mods: data.otherPrefixes }, { title: 'Суффиксы', mods: data.otherSuffixes }];
const copied = ref('');

async function copy(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  copied.value = text;
}

const ruName = (item: string) => data.types.find(type => type.item === item)?.name.replace(/^Табличка | табличка$/u, '') ?? item;

function strategyName(id: string): string {
  return strategies.find(m => m.id === id)?.name ?? id;
}

const linked = computed(() => data.types.filter(t => t.mechanic).map(type => {
  const mechanic = strategies.find(m => m.id === type.mechanic);
  const status = mechanic?.status;
  return {
    id: type.mechanic as string,
    name: mechanic?.name ?? type.mechanic,
    tablet: type.name,
    take: data.prefixes.filter(p => p.fits.includes(type.item)).map(p => p.name.toLowerCase()).concat(data.suffixes.filter(x => x.fits.includes(type.item)).map(x => x.name.toLowerCase())).join(', ') || 'подходящих модов в списке нет',
    statusValue: status?.value ?? 'unknown',
    statusLabel: statusLabels[status?.value ?? 'unknown'],
    statusText: status ? `${status.note} (проверено ${status.checked})` : '',
  };
}));
</script>

<style scoped>
.tablet-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: radial-gradient(ellipse at top left, #242d48, transparent 55%), var(--well); font-size: 14px; line-height: 1.5; }
.tablet-page > .own { padding-left: clamp(14px, 3cqw, 48px); }
.tablet-page > * { max-width: 1390px; margin-left: auto; margin-right: auto; padding-left: clamp(14px, 3cqw, 48px); padding-right: clamp(14px, 3cqw, 48px); }
.tablet-page > header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 24px; }
.tablet-page h1, .tablet-page h2, .tablet-page h3, .tablet-page ol, .tablet-page ul, .tablet-page p { margin: 0; }
.tablet-page h1 { font-size: 26px; }
.tablet-page h2 { font-size: 18px; margin: 28px auto 12px; }
.tablet-page h3 { font-size: 15px; margin-bottom: 8px; }
.back { cursor: pointer; background: none; border: 1px solid #3a4560; color: inherit; border-radius: 8px; padding: 6px 12px; }
.meta { margin-top: 12px !important; margin-bottom: 12px !important; color: #aab4cc; font-size: 13px; }
.tb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 12px; }
.tb-card { display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 12px; background: #1c2338; border: 1px solid #2a3450; }
.tb-top { display: flex; gap: 10px; align-items: flex-start; }
.tb-top img { width: 56px; height: 56px; flex: none; object-fit: contain; }
.tb-top img[src*="farm-guides"] { object-fit: cover; border-radius: 10px; }
.tb-top h3 { margin: 0; }
.tb-top h3 :deep(.item-ref) { margin: 0; padding: 0; border: 0; background: none; color: inherit; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
.tb-top h3 :deep(.item-ref img) { display: none; }
.tb-card p { color: #c8d0e4; font-size: 13px; margin-top: 4px !important; }
.tb-price { display: flex; justify-content: space-between; align-items: baseline; }
.tb-price strong { font-size: 20px; color: #ffd27a; }
.tb-price span { color: #aab4cc; font-size: 13px; }
.copy { display: flex; justify-content: space-between; align-items: center; gap: 8px; cursor: pointer; background: #101927; color: inherit; border: 1px solid #3a4560; border-radius: 8px; padding: 6px 10px; font: inherit; }
.copy span { color: #8ab4f8; font-size: 12px; }
.tb-top p { margin-top: 2px !important; }
.link { margin-top: auto; cursor: pointer; align-self: flex-start; background: #3a2a1c; color: #ffe0b9; border: 1px solid #ffb86b66; border-radius: 999px; padding: 4px 12px; font: inherit; }
.link.muted { cursor: default; background: none; color: #aab4cc; border-color: #3a4560; }
.status { font-size: 12px !important; color: #aab4cc !important; }
.badge { align-self: flex-start; border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; }
.badge.works { background: #1e3b2a; color: #8fe0a8; }
.badge.nerfed { background: #40262a; color: #ffa8a8; }
.badge.unknown { background: #2a3450; color: #c8d0e4; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 24px; }
.mods { list-style: none; padding: 0; display: grid; gap: 10px; }
.mods li { display: flex; gap: 12px; padding: 12px; border-radius: 10px; background: #1c2338; border-left: 4px solid #8ab4f8; }
.mods li.rank-1 { border-left-color: #ffd27a; }
.mods li.rank-2 { border-left-color: #f5a86b; }
.rank { width: 22px; height: 22px; flex: none; border-radius: 50%; background: #2a3450; text-align: center; line-height: 22px; font-weight: 700; }
.roll { color: #8ab4f8; font-weight: 600; margin-left: 6px; }
.mods p { color: #c8d0e4; font-size: 13px; margin-top: 2px !important; }
.mods small { color: #8a94ad; font-size: 12px; }
.more { margin-top: 16px; }
.more summary { cursor: pointer; color: #8ab4f8; margin-bottom: 12px; }
.plain { list-style: none; display: grid; gap: 8px; }
.plain li { display: grid; gap: 6px; padding: 10px 12px; border-radius: 10px; background: #1c2338; }
.own { grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr)); }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.tabs button { cursor: pointer; font: inherit; color: inherit; background: none; border: 1px solid #3a4560; border-radius: 999px; padding: 4px 14px; }
.tabs button[aria-pressed=true] { background: #3b3566; border-color: #8ab4f8; }
.copy code { min-width: 0; overflow-wrap: anywhere; text-align: left; font-size: 12px; }
.copy span { flex: none; }
.mods li > div { min-width: 0; flex: 1; }
.mods .copy { width: 100%; margin: 6px 0; }
.sources { margin: 28px auto 40px; color: #aab4cc; font-size: 13px; }
.sources summary { cursor: pointer; }
.sources a { color: #8ab4f8; }
.sources ul { padding-left: 18px; margin-top: 8px !important; }
.sources p { margin-top: 8px !important; }
@media (max-width: 800px) { .tablet-page { grid-area: 2 / 1; } .tablet-page > header { align-items: flex-start; } }
</style>
