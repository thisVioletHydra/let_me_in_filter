<template>
  <section class="bases page-body">
    <header class="page-head">
      <div>
        <h1>Мои базы</h1>
        <p>Свои правила для экипировки. Сохраняются сразу и попадают в скачанный .filter.</p>
      </div>
      <button class="button" @click="emit('back')">
        ← Все предметы
      </button>
    </header>

    <RuleList title="Мои правила" :rows="rows" :sortable="baseRules.length > 1" :open-id="openId" @open="toggleOpen" @toggle="toggleEnabled" @remove="removeRow" @move="move">
      <template #details="{ id }">
        <template v-for="rule in baseRules" :key="rule.id">
          <article v-if="String(rule.id) === id && opened.has(rule.id)">
            <div class="row top">
              <div class="chips" role="group" aria-label="Действие">
                <button :aria-pressed="rule.action === 'Show'" @click="patch(rule, { action: 'Show' })">
                  Показывать
                </button>
                <button :aria-pressed="rule.action === 'Hide'" @click="patch(rule, { action: 'Hide' })">
                  Скрывать
                </button>
              </div>
            </div>
            <div class="row">
              <span class="label">Редкость</span>
              <div class="chips">
                <button v-for="[value, label] in rarities" :key="value" :aria-pressed="rule.rarities.includes(value)" @click="patch(rule, { rarities: toggle(rule.rarities, value) })">
                  {{ label }}
                </button>
              </div>
            </div>

            <div class="row">
              <span class="label">Тип</span>
              <select aria-label="Добавить тип предмета" @change="addClass(rule, $event)">
                <option value="">
                  {{ rule.classes.length ? 'Добавить ещё…' : 'Все типы' }}
                </option>
                <option v-if="rule.classes.length" value="all">
                  Все типы
                </option>
                <option v-for="[value, label] in gearClasses.filter(([value]) => !rule.classes.includes(value))" :key="value" :value="value">
                  {{ label }}
                </option>
              </select>
              <div class="chips">
                <button v-for="value in rule.classes" :key="value" :title="`Убрать: ${className(value)}`" @click="patch(rule, { classes: toggle(rule.classes, value) })">
                  {{ className(value) }} ×
                </button>
              </div>
            </div>

            <div class="ranges">
              <label v-for="range in ranges" :key="range.field">
                <span>{{ range.label }} <b>{{ rule[range.field] || 'любое' }}</b></span>
                <input type="range" :min="range.min" :max="range.max" :value="rule[range.field]" :style="{ '--fill': (rule[range.field] - range.min) / (range.max - range.min) * 100 + '%' }" @input="slide(rule, range.field, $event)">
              </label>
            </div>

            <div class="row">
              <label class="check"><input type="checkbox" :checked="rule.clean" @change="patch(rule, { clean: !rule.clean })"> Без осквернённых</label>
              <div v-if="rule.action === 'Show'" class="row colors" role="group" aria-label="Цвет рамки">
                <span class="label">Цвет рамки</span>
                <button v-for="color in swatches" :key="color" type="button" class="swatch" :style="{ background: color }" :aria-label="`Цвет ${color}`" :aria-pressed="rule.color === color" @click="patch(rule, { color })"></button>
                <label class="swatch custom" :class="{ chosen: !swatches.includes(rule.color) }" :style="swatches.includes(rule.color) ? undefined : { background: rule.color }" title="Свой цвет">+<input type="color" aria-label="Свой цвет рамки" :value="rule.color" @input="slide(rule, 'color', $event)"></label>
              </div>
            </div>
            <div class="row end">
              <small>Изменения уже сохранены</small>
              <button type="button" class="button primary" @click="opened.delete(rule.id)">
                Применить
              </button>
            </div>
          </article>
        </template>
      </template>
      <p v-if="!baseRules.length" class="empty">
        Пока своих правил нет, фильтр стандартный. Например: все белые сапоги от 82 уровня.
      </p>
      <p v-else-if="baseRules.length > 1" class="empty">
        Верхнее правило главнее.
      </p>
      <p v-if="deleted" class="empty" role="status">
        Правило удалено.
        <button class="text-button" @click="bringBack">Отменить</button>
      </p>
      <button class="button primary add" @click="add">
        + Добавить правило
      </button>
    </RuleList>
    <p class="note">
      Ценные базы, подсвеченные ярче, выглядят как раньше, и «Скрывать» их не прячет.
    </p>
  </section>
</template>

<script setup lang="ts">
import type { BaseRule } from '../../studio/base-rules.ts';

import { computed, reactive, ref } from 'vue';
import type { RuleRow } from '../shared/RuleList.vue';

import RuleList from '../shared/RuleList.vue';
import { baseRules, gearClasses, newBaseRule, rarities, saveBaseRules } from '../../studio/base-rules.ts';

const emit = defineEmits<{ back: [] }>();

const ranges = [
  { field: 'minLevel', label: 'Уровень предмета от', min: 1, max: 100 },
  { field: 'maxLevel', label: 'Уровень предмета до', min: 1, max: 100 },
  { field: 'quality', label: 'Качество от', min: 0, max: 20 },
  { field: 'sockets', label: 'Гнёзд от', min: 0, max: 4 },
] as const;

const swatches = ['#8fd3ff', '#79dbba', '#ffca8e', '#ff8fa3', '#c9a7ff', '#ffffff'];
// Saved rules start folded. A new one opens for editing.
const opened = reactive(new Set<number>());

function add(): void {
  const id = Math.max(0, ...baseRules.value.map((rule) => rule.id)) + 1;
  save([...baseRules.value, newBaseRule(id)]);
  deleted.value = undefined;
  opened.clear();
  opened.add(id);
}

function save(rules: BaseRule[]): void {
  saveBaseRules(rules);
}

const deleted = ref<{ rule: BaseRule, index: number }>();
const openId = computed(() => String([...opened].at(-1) ?? ''));
const rows = computed<RuleRow[]>(() => baseRules.value.map((rule) => ({
  id: String(rule.id),
  title: summary(rule),
  color: rule.action === 'Show' ? rule.color : '#e0707a',
  enabled: rule.enabled,
})));
const rowIndex = (id: string): number => baseRules.value.findIndex((rule) => String(rule.id) === id);

function toggleOpen(id: string): void {
  const rule = Number(id);
  const wasOpen = opened.has(rule);
  opened.clear();
  if (wasOpen === false)
    opened.add(rule);
}

function toggleEnabled(id: string): void {
  const rule = baseRules.value[rowIndex(id)];
  patch(rule, { enabled: !rule.enabled });
}

function removeRow(id: string): void {
  const index = rowIndex(id);
  deleted.value = { rule: baseRules.value[index], index };
  save(baseRules.value.filter((_, position) => position !== index));
}

function bringBack(): void {
  if (deleted.value) {
    const next = [...baseRules.value];
    next.splice(deleted.value.index, 0, deleted.value.rule);
    save(next);
  }

  deleted.value = undefined;
}

function move(id: string, to: number): void {
  const next = [...baseRules.value];
  next.splice(to, 0, ...next.splice(rowIndex(id), 1));
  save(next);
}

function patch(rule: BaseRule, change: Partial<BaseRule>): void {
  save(baseRules.value.map((entry) => entry.id === rule.id ? { ...entry, ...change } : entry));
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
}

function slide(rule: BaseRule, field: keyof BaseRule, event: Event): void {
  if (event.target instanceof HTMLInputElement)
    patch(rule, { [field]: field === 'color' ? event.target.value : event.target.valueAsNumber });
}

function addClass(rule: BaseRule, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement))
    return;

  const { value } = event.target;
  event.target.value = '';
  if (value)
    patch(rule, { classes: value === 'all' ? [] : [...rule.classes, value] });
}

function className(value: string): string {
  return gearClasses.find(([name]) => name === value)?.[1] ?? value;
}

function summary(rule: BaseRule): string {
  if (rule.rarities.length === 0)
    return 'Выбери хотя бы одну редкость, иначе правило не работает';

  const rarity = rarities.filter(([value]) => rule.rarities.includes(value)).map(([, label]) => label.toLowerCase()).join(', ');
  const types = rule.classes.length ? rule.classes.map(className).join(', ').toLowerCase() : 'вся экипировка';
  const low = Math.min(rule.minLevel, rule.maxLevel);
  const high = Math.max(rule.minLevel, rule.maxLevel);
  const extra = [
    high < 100 ? `уровень ${low}–${high}` : low > 1 ? `уровень ${low}+` : 'любой уровень',
    rule.quality ? `качество ${rule.quality}+` : '',
    rule.sockets ? `гнёзд ${rule.sockets}+` : '',
    rule.clean ? 'без осквернённых' : '',
  ].filter(Boolean).join(', ');

  return `${rule.action === 'Show' ? 'Показывать' : 'Скрывать'}: ${types} (${rarity}), ${extra}`;
}
</script>

<style scoped>
.bases { color-scheme: dark; grid-column: 2 / -1; overflow: auto; padding: 24px; display: flex; flex-direction: column; gap: 14px; min-inline-size: 0; }
header { display: flex; justify-content: space-between; gap: 16px; align-items: start; }
h1 { margin: 0 0 4px; }
p { margin: 0; color: var(--muted); max-inline-size: 70ch; }
article { display: flex; flex-direction: column; gap: 12px; padding: 12px 16px 16px; border-block-start: 1px solid var(--line); }
.rule-list { flex-shrink: 0; max-inline-size: 860px; }
.empty { margin: 0; padding: 10px 14px 0; font-size: 12px; }
.end { justify-content: flex-end; }
.end small { color: var(--muted); }
input[type="checkbox"] { accent-color: var(--accent-solid); inline-size: 16px; block-size: 16px; }
input[type="range"] { appearance: none; block-size: 22px; margin: 0; background: transparent; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { block-size: 6px; border-radius: 99px; background: linear-gradient(to right, var(--accent-solid) var(--fill), #1b2437 var(--fill)); }
input[type="range"]::-webkit-slider-thumb { appearance: none; inline-size: 18px; block-size: 18px; margin-block-start: -6px; border: 3px solid var(--accent-solid); border-radius: 50%; background: white; }
input[type="range"]::-moz-range-track { block-size: 6px; border-radius: 99px; background: #1b2437; }
input[type="range"]::-moz-range-progress { block-size: 6px; border-radius: 99px; background: var(--accent-solid); }
input[type="range"]::-moz-range-thumb { inline-size: 12px; block-size: 12px; border: 3px solid var(--accent-solid); border-radius: 50%; background: white; }
.colors .label { inline-size: auto; }
.swatch { position: relative; inline-size: 26px; block-size: 26px; padding: 0; border: 2px solid transparent; border-radius: 50%; cursor: pointer; }
.swatch[aria-pressed="true"], .swatch.chosen { border-color: white; box-shadow: 0 0 0 2px var(--accent-solid); }
.custom { display: grid; place-items: center; background: #1b2437; color: var(--muted); }
.custom input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.label { inline-size: 72px; color: var(--muted); font-size: 13px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips button { padding: 5px 12px; border: 1px solid var(--line-hover); border-radius: 99px; background: transparent; color: var(--muted); cursor: pointer; }
.chips button[aria-pressed="true"] { background: var(--accent-solid); border-color: transparent; color: white; }
.check { display: flex; align-items: center; gap: 7px; }
.ranges { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 24px; }
.ranges label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.add { align-self: start; margin: 12px 14px; }
select { max-inline-size: 240px; }
@media (max-width: 800px) {
  .bases { grid-column: 1 / -1; padding: 12px; }
}
</style>
