<template>
  <section class="budget page-body" aria-labelledby="budget-title" :data-update-blocked="(link || code) ? '' : undefined">
    <header class="page-head"><h1 id="budget-title">Стоимость билда</h1></header>
    <p class="lead">{{ t('Список экипировки и примерный бюджет в DIV.', 'Equipment checklist and estimated budget in DIV.') }}</p>
    <form novalidate @submit.prevent="estimate">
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
        <strong class="result-label"><Wallet :size="19" aria-hidden="true" />{{ total.known === 0 ? t('Нет оценённых предметов', 'No priced items') : total.known === total.count ? t('Примерный итог', 'Estimated total') : t('Частичная сумма', 'Partial total') }}</strong>
        <Money v-if="total.known" class="total" unit="Divine" label>≈ {{ formatDivines(total.cost) }}</Money>
        <div class="coverage">
          <span>{{ t('Оценено', 'Priced') }}: <b>{{ total.known }} / {{ total.count }}</b></span>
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
      <details class="budget-info">
        <summary><Info :size="19" aria-hidden="true" /><span>{{ t('Что учтено?', 'What is included?') }}</span><ChevronDown class="chevron" :size="18" aria-hidden="true" /></summary>
        <div class="info-body">
          <p>{{ t('Средняя цена уникальной вещи, без поправки на роллы и осквернение. Это не предложение трейда.', 'Typical unique price, not adjusted for rolls or corruption. Not a trade listing.') }}</p>
          <p>{{ t('Считаем надетые вещи активного комплекта и вставленные в дерево самоцветы. Камни умений, руны, крафт и запас из инвентаря не включены.', 'Includes equipped items in the active set and socketed tree jewels. Skill gems, runes, crafting and inventory spares are excluded.') }}</p>
        </div>
      </details>
      <h2 class="items-title">{{ t('Список покупок', 'Shopping list') }}<span>{{ total.count }}</span></h2>
      <ol class="shopping">
        <li v-for="(row,index) in rows" :key="index">
          <div class="item-head">
            <div class="item-name"><strong>{{ row.name }}</strong><small>{{ row.slots.join(' · ') }}<template v-if="row.base && row.base !== row.name"> · {{ row.base }}</template></small></div>
            <span class="quantity" :title="t('Количество', 'Quantity')">× {{ row.quantity }}</span>
          </div>
          <div class="price">
            <div class="row-value">
              <Money v-if="unit(row,index) !== undefined" unit="Divine" label>≈ {{ formatDivines((unit(row,index) ?? 0) * row.quantity) }}</Money>
              <span v-else class="unpriced"><CircleHelp :size="17" aria-hidden="true" />{{ row.reason === 'league' ? t('Лига не совпала или не указана', 'Different or unspecified league') : row.reason === 'variant' ? t('Цена зависит от варианта', 'Variant price unknown') : t('Нет котировки', 'No quote') }}</span>
            </div>
            <small v-if="custom(index) !== undefined" class="manual-mark"><Pencil :size="13" aria-hidden="true" />{{ t('Введено вручную', 'Manual price') }}</small>
          </div>
          <details class="item-details"><summary :aria-label="t('Свойства и ручная цена', 'Item details and manual price')"><SlidersHorizontal :size="17" aria-hidden="true" /><span>{{ t('Свойства и цена', 'Details and price') }}</span><ChevronDown class="chevron" :size="18" aria-hidden="true" /></summary>
            <div class="details-body">
              <pre>{{ row.details }}</pre>
              <a v-if="marketMatches" class="trade-link" :href="trade(row)" target="_blank" rel="noopener noreferrer" :aria-label="row.rarity === 'UNIQUE' ? t('Найти уникальный предмет на трейде', 'Find this unique on trade') : t('Трейд: поиск по базе, без фильтра роллов', 'Search trade by base, no roll filters')" :title="row.rarity === 'UNIQUE' ? t('Поиск уникального предмета', 'Find unique') : t('Поиск только по базе, без роллов', 'Search base only, without rolls')">{{ row.rarity === 'UNIQUE' ? t('Трейд', 'Trade') : t('Трейд · по базе', 'Trade · base only') }}<TradeMark /></a>
              <label :for="'manual-' + index">{{ t('Своя цена за штуку (DIV)', 'Your unit price (DIV)') }}</label>
              <input :id="'manual-' + index" v-model="manual[index]" type="number" min="0.000001" max="1000000000" step="any" inputmode="decimal" :aria-invalid="hasInvalid(index)" :placeholder="row.price === undefined ? '—' : String(row.price)">
              <small v-if="hasInvalid(index)" role="alert">{{ t('Укажи цену больше нуля и не выше 1 млрд DIV.', 'Enter a price above zero and at most 1 billion DIV.') }}</small>
            </div>
          </details>
        </li>
      </ol>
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

import { AlertTriangle, Calculator, ChevronDown, CircleHelp, Database, ExternalLink, Info, Pencil, SlidersHorizontal, Wallet } from 'lucide-vue-next';
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { english } from '#i18n/locale.ts';
import { purchaseLink } from '#features/farm/purchase-link.ts';
import { equipped, exportXml, priceGear, profileLink, sameLeague } from './budget.ts';

import Money from '#shared/components/Money.vue';
import TradeMark from '#shared/components/TradeMark.vue';
import book from '#shared/data/uniques.json';

const t = (ru: string, en: string): string => english ? en : ru;
const locale = english ? 'en-GB' : 'ru-RU';
const formatDivines = (value: number): string => value.toLocaleString(locale, { maximumFractionDigits: 4 });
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
.summary { display: grid; gap: 10px; padding: 24px; margin-bottom: 12px; }
.result-label { display: flex; align-items: center; gap: 9px; font-size: 17px; }
.result-label svg { flex: none; color: var(--muted); }
.summary .total { justify-self: start; justify-content: flex-start; color: #f4deaf; font-size: clamp(25px, 6vw, 36px); line-height: 1.25; white-space: normal; flex-wrap: wrap; gap: 8px; }
.summary .total :deep(img) { width: 25px; height: 25px; }
.summary .total :deep(abbr) { font-size: 13px; }
.coverage { display: grid; gap: 8px; font-size: 13px; margin-block: 6px; font-variant-numeric: tabular-nums; }
.coverage b, .source strong { color: var(--text); }
.coverage progress { width: 100%; block-size: 6px; accent-color: var(--accent); border: 0; border-radius: 999px; }
.coverage progress::-webkit-progress-bar { background-color: var(--panel-raised); border-radius: 999px; }
.coverage progress::-webkit-progress-value { background-color: var(--accent); border-radius: 999px; }
.source { display: grid; grid-template-columns: auto minmax(0,1fr) auto; align-items: center; gap: 8px; padding-top: 14px; border-top: 1px solid var(--line); font-size: 12px; }
.source div { display: grid; gap: 3px; }
.source time { align-self: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
.stale { display: flex; align-items: flex-start; gap: 9px; color: #ffca8e; background: rgb(223 153 85 / 8%); padding: 12px; border-radius: 10px; font-size: 12px; margin: 4px 0 0; }
.stale svg { flex: none; margin-top: 1px; }
.stale small { display: block; color: var(--muted); font-size: 12px; }
.budget-info, .import-info { padding-inline: 16px; margin-bottom: 22px; }
.info-body { display: grid; gap: 10px; padding: 0 0 14px; font-size: 13px; }
.info-body p { margin: 0; }
.items-title { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin: 0 0 14px; font-size: 20px; }
.items-title span { color: var(--muted); font-size: 13px; }
.shopping { list-style: none; display: grid; gap: 14px; margin: 0 0 24px; padding: 0; }
.shopping li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto); align-items: start; column-gap: 20px; padding: 18px 20px 6px; }
.item-head { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.item-name { display: grid; gap: 6px; min-width: 0; }
.item-name strong { font-size: 16px; line-height: 1.4; }
.item-name small { font-size: 12px; }
.quantity { margin-inline-start: auto; padding: 5px 9px; font-size: 12px; white-space: nowrap; color: var(--text); background: var(--well); border-radius: 8px; }
.price { display: grid; gap: 3px; text-align: end; }
.row-value { font-size: 21px; font-variant-numeric: tabular-nums; }
.row-value :deep(.catalog-price) { color: #f4deaf; flex-wrap: wrap; white-space: normal; }
.unpriced, .manual-mark { display: flex; align-items: center; gap: 6px; }
.unpriced { font-size: 13px; min-width: 0; color: var(--muted); }
.unpriced svg, .manual-mark svg { flex: none; }
.manual-mark { justify-content: flex-end; font-size: 12px; }
.item-details { grid-column: 1 / -1; border-top: 1px solid var(--line); margin-top: 14px; }
.item-details summary { font-size: 13px; color: var(--muted); }
.details-body { display: grid; gap: 10px; padding-bottom: 14px; }
.details-body label { font-size: 13px; }
.budget pre { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; padding: 12px; border-radius: 10px; background: var(--well); font-size: 12px; line-height: 1.65; }
@media (max-width: 800px) { .budget { grid-area: 2 / 1; } }
@media (max-width: 540px) {
  .budget form { padding: 16px; }
  .summary { padding: 20px; }
  .budget button { width: 100%; }
  .shopping li { grid-template-columns: minmax(0, 1fr); row-gap: 10px; padding: 18px 16px 6px; }
  .price { text-align: start; justify-items: start; }
  .manual-mark { justify-content: flex-start; }
  .item-details { margin-top: 2px; }
}
</style>
