<template>
  <section class="budget page-body" aria-labelledby="budget-title" :data-update-blocked="(link || code) ? '' : undefined">
    <header class="page-head"><h1 id="budget-title">Стоимость билда</h1></header>
    <div v-if="rows" class="import-bar">
      <a v-if="profile" :href="profile.url" target="_blank" rel="noopener noreferrer" class="character"><ExternalLink :size="15" />{{ profile.character }}</a>
      <button type="button" class="button" :aria-expanded="editing" @click="editing = !editing"><RefreshCw :size="16" />{{ editing ? t('Скрыть импорт', 'Hide import') : t('Другой билд', 'Change build') }}</button>
    </div>
    <p v-if="!rows" class="lead">{{ t('Список экипировки и примерный бюджет в DIV.', 'Equipment checklist and estimated budget in DIV.') }}</p>
    <form v-show="!rows || editing" novalidate @submit.prevent="estimate">
      <label for="build-url" class="field-label"><span class="step">1</span>{{ t('Ссылка poe.ninja', 'poe.ninja URL') }}</label>
      <input id="build-url" :aria-label="t('1. Ссылка на персонажа или билд poe.ninja', '1. poe.ninja character or build URL')" ref="urlField" v-model="link" type="url" inputmode="url" autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="https://poe.ninja/poe2/profile/…" :aria-invalid="error === 'link'">
      <a v-if="profile" :href="profile.url" target="_blank" rel="noopener noreferrer" class="open"><ExternalLink :size="16" aria-hidden="true" /> {{ t('Открыть билд', 'Open build') }} · {{ profile.character }}</a>
      <label v-if="profile && !profile.league" class="league-confirm">
        <input v-model="useSnapshotLeague" type="checkbox">
        {{ t('В ссылке PoB нет лиги. Для сравнения использовать рынок:', 'PoB links do not specify a league. Compare against this market:') }} {{ book.league }}
      </label>
      <label for="build-code" class="field-label"><span class="step">2</span>{{ t('Код PoB 2', 'PoB 2 code') }}</label>
      <p id="code-help">{{ t('Скопируй «Import Code for Path of Building» со страницы билда.', 'Copy “Import Code for Path of Building” from the build page.') }}</p>
      <textarea id="build-code" :aria-label="t('2. Код экспорта PoB 2', '2. PoB 2 export code')" ref="codeField" v-model="code" rows="3" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="code-help" :aria-invalid="(error === 'code' || error === 'missing')" placeholder="eN… / XML"/>
      <button type="submit" class="button primary" :disabled="busy"><Calculator :size="18" aria-hidden="true" /> {{ busy ? t('Считаю…','Calculating…') : t('Оценить билд', 'Estimate build') }}</button>
    </form>
    <p v-if="error" role="alert" class="issue">{{ error === 'link' ? t('Нужна HTTPS-ссылка PoE 2 с poe.ninja (profile, builds или pob).', 'Enter an HTTPS poe.ninja PoE 2 URL (profile, builds or pob).') : error === 'missing' ? t('Ссылка принята. Теперь вставь код PoB с этой страницы.', 'URL accepted. Now paste the PoB code from that page.') : t('Не удалось прочитать экспорт. Скопируй полный код или XML из PoB 2 (не ссылку на него).', 'Could not read the export. Paste the full PoB 2 code or XML, not a link to it.') }}</p>
    <div role="status" aria-live="polite" class="result-status">
      <p v-if="rows?.length === 0" class="empty-result">{{ t('В активном комплекте нет экипировки.', 'No equipment in the active set.') }}</p>
      <section v-else-if="rows" class="summary">
        <div class="result-amount">
        <strong class="result-label"><Wallet :size="19" aria-hidden="true" />{{ total.known === 0 ? t('Нет оценённых предметов', 'No priced items') : total.known === total.count ? t('Примерный итог', 'Estimated total') : t('Частичная сумма', 'Partial total') }}</strong>
        <Money v-if="total.known" class="total" unit="Divine" label>≈ {{ formatDivines(total.cost) }}</Money>
        </div>
        <div class="coverage">
          <span>{{ t('Оценено', 'Priced') }}: <b>{{ total.known }} / {{ total.count }}</b></span>
          <small v-if="total.count > total.known" class="missing">{{ t('Без цены', 'Unpriced') }}: {{ total.count - total.known }} · {{ t('не входят в сумму', 'excluded from total') }}</small>
          <progress :value="total.known" :max="total.count" :aria-label="t('Доля оценённой экипировки', 'Priced equipment coverage')" />
        </div>
        <div class="source">
          <Database :size="16" aria-hidden="true" />
          <div><span>{{ t('Снимок цен poe.ninja', 'poe.ninja price snapshot') }}</span><strong>{{ book.league }}</strong></div>
          <time :datetime="book.fetchedAt">{{ date }}</time>
        </div>
        <p v-if="stale" class="stale"><AlertTriangle :size="17" aria-hidden="true" /><span>{{ t('Снимок старше суток.', 'Snapshot is more than a day old.') }}<small>{{ t('Сверь цены на трейде.', 'Check trade prices.') }}</small></span></p>
      </section>
    </div>
    <template v-if="rows?.length">
      <section v-if="expensive.length" class="cost-drivers" aria-labelledby="cost-drivers-title">
        <h2 id="cost-drivers-title"><TrendingUp :size="17" />{{ t('Самое дорогое', 'Biggest costs') }}<small>{{ t('из оценённого', 'of priced gear') }}</small></h2>
        <ol>
          <li v-for="{ row, index, cost } in expensive" :key="index">
            <ItemArt :row="row" />
            <span><strong>{{ row.name }}</strong><small>{{ Math.round(cost / total.cost * 100) }}% {{ t('из известной суммы', 'of known total') }}</small></span>
            <Money unit="Divine" label>≈ {{ formatDivines(cost) }}</Money>
          </li>
        </ol>
      </section>
      <h2 class="items-title">{{ t('Список покупок', 'Shopping list') }}<span>{{ total.count }} · {{ t('дорогие первыми', 'highest cost first') }}</span></h2>
      <ol class="shopping">
        <li v-for="({ row, index, cost }, position) in ordered" :key="index" :data-priced="cost !== undefined">
          <h3 v-if="position === 0 || (cost === undefined && ordered[position - 1]?.cost !== undefined)" class="group-label">
            <template v-if="cost !== undefined">{{ t('Есть цена', 'Priced') }}</template>
            <template v-else>{{ t('Без цены — уточни вручную', 'Unpriced — add prices manually') }}</template>
          </h3>
          <div class="item-head">
            <ItemArt :row="row" />
            <div class="item-name"><strong>{{ row.name }}</strong><small>{{ row.slots.join(' · ') }}<template v-if="row.base && row.base !== row.name"> · {{ row.base }}</template></small></div>
            <span class="quantity" :title="t('Количество', 'Quantity')">×{{ row.quantity }}</span>
          </div>
          <div class="price">
            <div class="row-value">
              <Money v-if="cost !== undefined" unit="Divine" label>≈ {{ formatDivines(cost) }}</Money>
              <span v-else class="unpriced"><CircleHelp :size="15" aria-hidden="true" />{{ row.reason === 'league' ? t('Лига не совпала или не указана', 'Different or unspecified league') : row.reason === 'variant' ? t('Цена зависит от варианта', 'Variant price unknown') : t('Нет котировки', 'No quote') }}</span>
            </div>
            <small v-if="custom(index) !== undefined" class="manual-mark"><Pencil :size="12" aria-hidden="true" />{{ t('Вручную', 'Manual') }}</small>
          </div>
          <div class="manual-field">
            <label :for="'manual-' + index">{{ t('Своя цена за шт. (DIV)', 'Your unit price (DIV)') }}</label>
            <input :id="'manual-' + index" :value="manual[index] ?? ''" type="number" min="0.000001" max="1000000000" step="any" inputmode="decimal" :aria-invalid="hasInvalid(index)" :aria-label="t('Своя цена за шт. (DIV)', 'Your unit price (DIV)') + ': ' + row.name" :placeholder="row.price === undefined ? '—' : String(row.price)" @change="setManual(index, $event)" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()">
            <small v-if="hasInvalid(index)" role="alert">{{ t('Цена: от 0 до 1 млрд DIV, не включая ноль.', 'Price: above zero and at most 1 billion DIV.') }}</small>
          </div>
          <details class="item-details"><summary :aria-label="t('Свойства и трейд', 'Item details and trade') + ': ' + row.name" :title="t('Свойства и трейд', 'Item details and trade')"><SlidersHorizontal :size="17" aria-hidden="true" /><span>{{ t('Свойства', 'Details') }}</span><ChevronDown class="chevron" :size="16" aria-hidden="true" /></summary>
            <div class="details-body">
              <pre>{{ row.details }}</pre>
              <a v-if="marketMatches" class="trade-link" :href="trade(row)" target="_blank" rel="noopener noreferrer" :aria-label="row.rarity === 'UNIQUE' ? t('Найти уникальный предмет на трейде', 'Find this unique on trade') : t('Трейд: поиск по базе, без фильтра роллов', 'Search trade by base, no roll filters')" :title="row.rarity === 'UNIQUE' ? t('Поиск уникального предмета', 'Find unique') : t('Поиск только по базе, без роллов', 'Search base only, without rolls')">{{ row.rarity === 'UNIQUE' ? t('Трейд', 'Trade') : t('Трейд · по базе', 'Trade · base only') }}<TradeMark /></a>
            </div>
          </details>
        </li>
      </ol>
      <details class="budget-info">
        <summary><Info :size="19" aria-hidden="true" /><span>{{ t('Что учтено?', 'What is included?') }}</span><ChevronDown class="chevron" :size="18" aria-hidden="true" /></summary>
        <div class="info-body">
          <p>{{ t('Средняя цена уникальной вещи, без поправки на роллы и осквернение. Это не предложение трейда.', 'Typical unique price, not adjusted for rolls or corruption. Not a trade listing.') }}</p>
          <p>{{ t('Считаем надетые вещи активного комплекта и вставленные в дерево самоцветы. Камни умений, руны, крафт и запас из инвентаря не включены.', 'Includes equipped items in the active set and socketed tree jewels. Skill gems, runes, crafting and inventory spares are excluded.') }}</p>
        </div>
      </details>
    </template>
    <details class="import-info">
      <summary><Info :size="18" aria-hidden="true" /><span>{{ t('Почему нужен код PoB?', 'Why is a PoB code required?') }}</span><ChevronDown :size="18" class="chevron" aria-hidden="true" /></summary>
      <div class="info-body">
        <p>{{ t('Одна ссылка не содержит экипировки. Код обрабатывается на этом устройстве.', 'The URL alone contains no equipment. The code is processed on this device.') }}</p>
        <a href="https://poe.ninja/docs/api" target="_blank" rel="noopener noreferrer" class="open"><ExternalLink :size="16" aria-hidden="true" />{{ t('Правила API poe.ninja', 'poe.ninja API guidelines') }}</a>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
import type { Row } from './budget.ts';

import { AlertTriangle, Calculator, ChevronDown, CircleHelp, Database, ExternalLink, Info, Pencil, RefreshCw, SlidersHorizontal, TrendingUp, Wallet } from 'lucide-vue-next';
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { english } from '#i18n/locale.ts';
import { purchaseLink } from '#features/farm/purchase-link.ts';
import { equipped, exportXml, priceGear, profileLink, sameLeague } from './budget.ts';

import Money from '#shared/components/Money.vue';
import ItemArt from './ItemArt.vue';
import TradeMark from '#shared/components/TradeMark.vue';
import book from '#shared/data/uniques.json';

const t = (ru: string, en: string): string => english ? en : ru;
const locale = english ? 'en-GB' : 'ru-RU';
const formatDivines = (value: number): string => value.toLocaleString(locale, { maximumFractionDigits: value >= 1 ? 2 : value >= 0.001 ? 4 : 6 });
const date = new Date(book.fetchedAt).toLocaleDateString(locale);
const stale = ref(false);
const link = ref('');
const code = ref('');
const profile = computed(() => profileLink(link.value));
const useSnapshotLeague = ref(false);
const referenceLeague = computed(() => profile.value?.league ?? (useSnapshotLeague.value ? book.league : ''));
const marketMatches = computed(() => sameLeague(referenceLeague.value, book.league));
const rows = shallowRef<Row[]>();
const manual = ref<Record<number, number | string>>({});
const busy = ref(false);
const editing = ref(true);
const error = ref<'link' | 'code' | 'missing'>();
const urlField = useTemplateRef<HTMLInputElement>('urlField');
const codeField = useTemplateRef<HTMLTextAreaElement>('codeField');
let sequence = 0;

function trade(row: Row): string {
  return purchaseLink({ label: row.name, type: row.base, name: row.rarity === 'UNIQUE' ? row.name : undefined, price: '' }, book.league);
}

function custom(index: number): number | undefined {
  const value = Number(manual.value[index]);

  return Number.isFinite(value) && value > 0 && value <= 1e9 ? value : undefined;
}
function hasInvalid(index: number): boolean {
  const value = manual.value[index];

  return value !== undefined && value !== '' && custom(index) === undefined;
}
function unit(row: Row, index: number): number | undefined {
  return hasInvalid(index) ? undefined : custom(index) ?? row.price;
}
function setManual(index: number, event: Event): void {
  if (event.target instanceof HTMLInputElement)
    manual.value[index] = event.target.value;
}

const ordered = computed(() => (rows.value ?? []).map((row, index) => {
  const price = unit(row,index);

  return { row, index, cost: price === undefined ? undefined : price * row.quantity };
}).sort((a,b) => (b.cost ?? -1) - (a.cost ?? -1)));
const expensive = computed(() => ordered.value.filter(entry => entry.cost !== undefined && entry.cost > 0).slice(0,3) as { row: Row, index: number, cost: number }[]);
const total = computed(() => (rows.value ?? []).reduce((sum,row,index) => {
  const price = unit(row,index);
  sum.count += row.quantity;
  if (price !== undefined) {
    sum.known += row.quantity;
    sum.cost += price * row.quantity;
  }

  return sum;
}, { known: 0, count: 0, cost: 0 }));

watch(link, () => { useSnapshotLeague.value = false; }, { flush: 'sync' });
watch([link, code, useSnapshotLeague], () => {
  ++sequence;
  busy.value = false;
  rows.value = undefined;
  editing.value = true;
  manual.value = {};
  error.value = undefined;
}, { flush: 'sync' });

async function estimate(): Promise<void> {
  const target = profile.value;
  error.value = undefined;
  if (!target || !code.value.trim()) {
    error.value = target ? 'missing' : 'link';
    (target ? codeField.value : urlField.value)?.focus();

    return;
  }

  const token = ++sequence;
  busy.value = true;
  try {
    const list = equipped(await exportXml(code.value));
    if (token === sequence) {
      stale.value = Date.now() - Date.parse(book.fetchedAt) > 86_400_000;
      rows.value = priceGear(list, referenceLeague.value, book);
      manual.value = {};
      editing.value = false;
    }
  } catch {
    if (token === sequence) error.value = 'code';
  } finally {
    if (token === sequence) busy.value = false;
  }
}
</script>

<style scoped>
.budget { grid-area: 2 / 2; overflow-y: auto; min-width: 0; min-height: 0; overflow-wrap: anywhere; background: var(--well); }
.budget :is(form, .lead, .shopping, .summary, .issue, .budget-info, .import-info, .items-title, .empty-result) { max-width: 52rem; }
.lead { margin: 0 0 24px; color: var(--muted); font-size: 14px; }
.budget :is(form, .summary, .shopping li, .budget-info, .import-info) { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; }
.budget form { display: grid; gap: 12px; padding: 20px; margin-bottom: 24px; }
.budget label { font-weight: 650; }
.budget .field-label { display: flex; gap: 10px; align-items: center; }
.budget .field-label:not(:first-child) { margin-top: 8px; }
.step { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--panel-raised); color: var(--text); font-size: 12px; }
.budget :is(input,textarea) { box-sizing: border-box; width: 100%; min-width: 0; min-height: 48px; padding: 12px; font-size: 16px; color: var(--text); background: var(--well); border: 1px solid var(--line-hover); border-radius: 10px; }
.budget textarea { resize: vertical; }
.budget .league-confirm { display: flex; align-items: center; gap: 10px; min-height: 44px; }
.budget .league-confirm input { width: 20px; min-height: 20px; flex-shrink: 0; }
.budget form p { margin: 0; }
.budget :is(p,small) { line-height: 1.55; }
.budget :is(small, #code-help, .source, .coverage, .info-body) { color: var(--muted); }
.budget :is(button,.open,summary,.trade-link) { min-height: 44px; }
.budget :is(.open,.trade-link,summary) { display: flex; align-items: center; gap: 9px; }
.budget :is(.open,.trade-link) { width: fit-content; max-width: 100%; text-decoration: none; font-weight: 600; }
.budget :is(.open,.trade-link,summary) svg { flex: none; }
.budget summary { cursor: pointer; list-style: none; font-weight: 600; }
.budget summary::-webkit-details-marker { display: none; }
.budget summary .chevron { margin-left: auto; color: var(--muted); }
.budget details[open] > summary .chevron { rotate: 180deg; }
.budget button { justify-self: start; gap: 8px; }
.issue { color: var(--text); border-inline-start: 3px solid #df9955; padding-inline-start: 12px; }
.empty-result { padding: 18px; border: 1px dashed var(--line-hover); border-radius: 12px; }
.import-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; max-width: 74rem; margin: -4px 0 12px; }
.character { display: flex; align-items: center; gap: 7px; min-width: 0; text-decoration: none; font-weight: 650; }
.character svg { flex: none; }
.import-bar button { display: inline-flex; align-items: center; gap: 7px; min-height: 40px; flex: none; width: auto; background: var(--card); }
.budget :is(.shopping, .summary, .budget-info, .import-info, .items-title, .empty-result) { max-width: 74rem; }
.summary { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 14px 24px; padding: 16px 20px; margin-bottom: 14px; }
.result-amount { display: grid; gap: 5px; }
.result-label { display: flex; align-items: center; gap: 8px; font-size: 14px; }
.result-label svg { flex: none; color: var(--muted); }
.summary .total { justify-self: start; color: #f4deaf; font-size: clamp(25px, 5vw, 34px); line-height: 1.2; flex-wrap: wrap; white-space: normal; }
.summary .total :deep(img) { width: 24px; height: 24px; }
.coverage { display: grid; gap: 5px; font-size: 13px; font-variant-numeric: tabular-nums; }
.coverage b, .source strong { color: var(--text); }
.coverage .missing { color: #ffca8e; font-size: 12px; }
.coverage progress { width: 100%; block-size: 6px; accent-color: var(--accent); border: 0; border-radius: 99px; }
.coverage progress::-webkit-progress-bar { background-color: var(--panel-raised); border-radius: 99px; }
.coverage progress::-webkit-progress-value { background-color: var(--accent); border-radius: 99px; }
.source { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; font-size: 11px; }
.source div { display: grid; flex: 1; min-width: 0; }
.source time { font-variant-numeric: tabular-nums; white-space: nowrap; }
.stale { grid-column: 1 / -1; display: flex; align-items: center; gap: 7px; color: #ffca8e; font-size: 12px; margin: 0; }
.stale svg { flex: none; }
.stale small { margin-left: 5px; color: var(--muted); }
.cost-drivers { max-width: 74rem; margin-bottom: 15px; }
.cost-drivers h2 { display: flex; gap: 7px; align-items: center; margin: 0 0 8px; font-size: 15px; }
.cost-drivers h2 svg { color: var(--gold); }
.cost-drivers h2 small { font-size: 12px; font-weight: 400; }
.cost-drivers ol { list-style: none; display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; padding: 0; margin: 0; }
.cost-drivers li { display: grid; grid-template-columns: auto minmax(0,1fr) auto; align-items: center; gap: 8px; min-width: 0; padding: 10px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; }
.cost-drivers li:first-child { border-color: color-mix(in srgb, var(--gold) 55%, var(--line)); }
.cost-drivers li > span { display: grid; min-width: 0; gap: 3px; font-size: 12px; }
.cost-drivers li strong { font-weight: 650; line-height: 1.25; }
.cost-drivers li small { font-size: 10px; }
.cost-drivers :deep(.catalog-price) { color: #f4deaf; white-space: normal; flex-wrap: wrap; font-size: 13px; }
.budget-info, .import-info { padding-inline: 14px; margin-bottom: 10px; }
.info-body { display: grid; gap: 8px; padding: 0 0 12px; font-size: 13px; }
.info-body p { margin: 0; }
.items-title { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin: 0 0 8px; font-size: 18px; }
.items-title span { color: var(--muted); font-size: 12px; font-weight: 400; text-align: end; }
.shopping { list-style: none; display: grid; gap: 0; margin: 0 0 14px; padding: 0; }
.budget .shopping li { display: grid; grid-template-columns: minmax(0,2fr) minmax(120px,1fr) 150px auto; align-items: center; gap: 6px 12px; padding: 8px 12px; border-radius: 0; border-bottom: 0; min-width: 0; }
.budget .shopping li:first-child, .budget .shopping li:has(.group-label) { border-radius: 12px 12px 0 0; }
.budget .shopping li:last-child, .budget .shopping li:has(+ li .group-label) { border-bottom: 1px solid var(--line); border-radius: 0 0 12px 12px; }
.budget .shopping li:has(+ li .group-label) { margin-bottom: 9px; }
.group-label { grid-column: 1 / -1; margin: 0 -12px 2px; padding: 4px 12px 7px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 12px; font-weight: 650; }
[data-priced="false"] .group-label { color: #ffca8e; }
.item-head { display: flex; align-items: center; gap: 9px; min-width: 0; }
.item-name { display: grid; gap: 3px; min-width: 0; }
.item-name strong { font-size: 14px; line-height: 1.23; }
.item-name small { font-size: 11px; line-height: 1.3; }
.quantity { margin-inline-start: auto; padding: 2px 5px; font-size: 12px; white-space: nowrap; color: var(--text); background: var(--well); border-radius: 5px; }
.price { display: grid; gap: 3px; text-align: end; min-width: 0; }
.row-value { font-size: 17px; font-variant-numeric: tabular-nums; }
.row-value :deep(.catalog-price) { color: #f4deaf; flex-wrap: wrap; white-space: normal; }
.unpriced, .manual-mark { display: flex; align-items: center; justify-content: flex-end; gap: 5px; }
.unpriced { font-size: 12px; min-width: 0; color: #ffca8e; }
.unpriced svg, .manual-mark svg { flex: none; }
.manual-mark { font-size: 11px; }
.manual-field { display: grid; gap: 4px; min-width: 0; }
.manual-field label { color: var(--muted); font-size: 11px; line-height: 1.2; }
.budget .manual-field input { min-height: 36px; padding: 5px 8px; font-size: 16px; }
.manual-field small { color: #ffca8e; }
.item-details { min-width: 0; }
.item-details summary { font-size: 12px; color: var(--muted); gap: 5px; }
.item-details[open] { grid-column: 1 / -1; border-top: 1px solid var(--line); }
.details-body { display: grid; gap: 5px; padding-bottom: 7px; }
.budget pre { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; padding: 10px; border-radius: 10px; background: var(--well); font-size: 12px; line-height: 1.5; }
@media (max-width: 1100px) {
  .summary { grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 10px 16px; }
  .source { grid-column: 1 / -1; }
  .cost-drivers ol { grid-template-columns: minmax(0,1fr); gap: 4px; }
  .cost-drivers li { padding: 5px 8px; }
}
@media (max-width: 800px) { .budget { grid-area: 2 / 1; } }
@media (max-width: 700px) {
  .budget form { padding: 16px; }
  .summary { grid-template-columns: minmax(0, 1fr); padding: 11px 12px; }
  .summary .total { font-size: 29px; }
  .coverage { grid-template-columns: auto minmax(0,1fr); align-items: center; }
  .coverage .missing { text-align: end; }
  .coverage progress { grid-column: 1 / -1; }
  .budget form button { width: 100%; }
  .budget .shopping li { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px 8px; padding: 8px 10px; }
  .group-label { margin-inline: -10px; padding-inline: 10px; }
  .item-head { grid-column: 1 / -1; }
  .price { text-align: start; justify-items: start; }
  .manual-mark, .unpriced { justify-content: flex-start; }
  .item-details { grid-column: 1 / -1; }
  .item-details summary { min-height: 38px; }
  .manual-field input { min-height: 44px; }
  .row-value { font-size: 16px; }
  .cost-drivers li :deep(.gear-art) { width: 28px; height: 28px; }
  .items-title { font-size: 16px; }
}
</style>
