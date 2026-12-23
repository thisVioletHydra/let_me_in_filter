<template>
  <section class="tablet-page" aria-labelledby="tablet-mods-title">
    <div class="inner">
      <header>
        <div><small>PATH OF EXILE 2　/　{{ data.patch }}</small><h1 id="tablet-mods-title">Таблички</h1></div>
        <button class="back" @click="emit('back')">← Все предметы</button>
      </header>
      <p class="meta">Обновлено {{ data.updated }}. {{ data.note }}</p>

      <h2>Цены</h2>
      <div class="tiles">
        <article v-for="type in types" :key="type.item" class="tile">
          <button class="icon-button corner" :title="'Скопировать «' + type.item + '»'" :aria-label="'Скопировать ' + type.item" @click="copy(type.item)">
            <component :is="copied === type.item ? Check : Copy" :size="15" />
          </button>
          <img :src="type.icon" alt="" draggable="false">
          <h3><ItemText :text="'[[' + type.name + ']]'" /></h3>
          <p class="price">{{ type.price }}<small>{{ type.divNote }}</small></p>
          <button v-if="type.mechanic" class="link" @click="emit('strategy', type.mechanic)">Стратегия →</button>
        </article>
      </div>

      <h2>Общие моды</h2>
      <p class="meta">Выпадают на любой табличке. Значок справа копирует английский текст для трейда.</p>
      <div class="columns">
        <div v-for="group in ranked" :key="group.title">
          <h3>{{ group.title }}</h3>
          <ul class="rows">
            <li v-for="mod in group.mods" :key="mod.en">
              <span class="rank" :class="'rank-' + mod.rank">{{ mod.rank }}</span>
              <div><p>{{ mod.name }} <b>{{ mod.roll }}</b></p><code>{{ mod.en }}</code><small v-if="mod.why">{{ mod.why }}</small></div>
              <button class="icon-button" :title="'Скопировать «' + mod.en + '»'" :aria-label="'Скопировать ' + mod.en" @click="copy(mod.en)"><component :is="copied === mod.en ? Check : Copy" :size="15" /></button>
            </li>
          </ul>
        </div>
      </div>
      <details>
        <summary>Остальные общие моды</summary>
        <div class="columns">
          <div v-for="group in others" :key="group.title">
            <h3>{{ group.title }}</h3>
            <ul class="rows">
              <li v-for="mod in group.mods" :key="mod.en">
                <div><p>{{ mod.ru }} <b>{{ mod.roll }}</b></p><code>{{ mod.en }}</code></div>
                <button class="icon-button" :title="'Скопировать «' + mod.en + '»'" :aria-label="'Скопировать ' + mod.en" @click="copy(mod.en)"><component :is="copied === mod.en ? Check : Copy" :size="15" /></button>
              </li>
            </ul>
          </div>
        </div>
      </details>

      <h2>Особые суффиксы</h2>
      <p class="meta">Есть только у своего типа. У табличек Храма и Облучённой особых модов не нашлось.</p>
      <div class="tabs" role="group" aria-label="Тип таблички">
        <button v-for="item in ownTypes" :key="item" :aria-pressed="selected === item" @click="selected = item">{{ shortName(item) }}</button>
      </div>
      <ul class="rows wide">
        <li v-for="mod in data.own[selected]" :key="mod.en">
          <div><p>{{ mod.ru }} <b>{{ mod.roll }}</b></p><code>{{ mod.en }}</code></div>
          <button class="icon-button" :title="'Скопировать «' + mod.en + '»'" :aria-label="'Скопировать ' + mod.en" @click="copy(mod.en)"><component :is="copied === mod.en ? Check : Copy" :size="15" /></button>
        </li>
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
import type { ExchangeRates } from '#market/economy';

import { Check, Copy } from 'lucide-vue-next';
import { computed, ref } from 'vue';

import extraIcons from '../../data/extra-icons.json';
import strategies from '../../data/farm-strategies.json';
import data from '../../data/tablet-mods.json';
import ItemText from '../shared/ItemText.vue';

const props = defineProps<{ rates?: ExchangeRates }>();
const emit = defineEmits<{ back: [], strategy: [id: string] }>();

const icons: Record<string, string> = extraIcons;
const statusLabels: Record<string, string> = { works: 'Работает', nerfed: 'Урезано', unknown: 'Не подтверждено' };

const types = computed(() => data.types.map(type => {
  const exalted = type.divine < 1 ? props.rates?.Exalted : undefined;
  return {
    ...type,
    icon: import.meta.env.BASE_URL + 'item-icons/' + icons[type.item],
    price: exalted ? Math.round(type.divine / exalted) + ' Ex' : type.divine.toFixed(2) + ' Div',
    divNote: exalted ? type.divine + ' Div' : '',
  };
}));

type Mod = { name: string, roll: string, rank: number, fits: string[], en: string, why?: string };
const ranked: { title: string, mods: Mod[] }[] = [{ title: 'Префиксы', mods: data.prefixes }, { title: 'Суффиксы', mods: data.suffixes }];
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
  return {
    id: type.mechanic as string,
    name: mechanic?.name ?? type.name,
    take: [...data.prefixes, ...data.suffixes].filter(mod => mod.fits.includes(type.item)).map(mod => mod.name.toLowerCase()).join(', '),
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
.tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.tile { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 24px 16px 20px; border-radius: 16px; background: #1c2338; text-align: center; }
.tile img { width: 72px; height: 72px; object-fit: contain; }
.tile h3 :deep(.item-ref) { margin: 0; padding: 0; border: 0; background: none; color: inherit; font-weight: inherit; }
.tile h3 :deep(.item-ref:hover) { color: #ffd27a; }
.tile h3 :deep(.item-ref img) { display: none; }
.tile h3 { display: grid; place-items: center; min-height: 3.1em; }
.price { color: #ffd27a; font-size: 22px; font-weight: 700; }
.price small { display: block; min-height: 18px; color: #9aa5c0; font-size: 12px; font-weight: 400; }
.tile .link { margin-top: auto; }
.icon-button { flex: none; display: grid; place-items: center; width: 32px; height: 32px; cursor: pointer; color: #9aa5c0; background: none; border: 0; border-radius: 8px; }
.icon-button:hover { color: #fff; background: #2a3450; }
.corner { position: absolute; top: 8px; right: 8px; }
.columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px; }
.columns h3 { margin-bottom: 8px; color: #9aa5c0; font-weight: 600; }
.rows { list-style: none; padding: 0; }
.rows li { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid #2a3450; }
.rows li > div { flex: 1; min-width: 0; }
.rows b { margin-left: 6px; color: #8ab4f8; }
.rows code { display: block; margin-top: 2px; color: #9aa5c0; font-size: 12px; overflow-wrap: anywhere; }
.rows small { display: block; margin-top: 4px; color: #c8d0e4; }
.wide { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; }
.rank { flex: none; width: 24px; height: 24px; border-radius: 50%; background: #2a3450; text-align: center; line-height: 24px; font-size: 12px; font-weight: 700; }
.rank-1 { background: #6b5326; color: #ffe2a3; }
.rank-2 { background: #5d3c2b; color: #ffc8a0; }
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
@container (max-width: 900px) { .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; } .plans { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 700px) { .columns, .wide, .plans { grid-template-columns: minmax(0, 1fr); gap: 0 24px; } .plans { gap: 12px; } h2 { margin-top: 40px; } header { align-items: flex-start; } }
@media (max-width: 800px) { .tablet-page { grid-area: 2 / 1; } }
</style>
