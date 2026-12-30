<template>
  <div class="equipment">
    <div class="row">
      <div class="chips" role="group" aria-label="Действие">
        <button type="button" :aria-pressed="rule.action === 'Show'" @click="rule.action = 'Show'">
          Показывать
        </button>
        <button type="button" :aria-pressed="rule.action === 'Hide'" @click="rule.action = 'Hide'">
          Скрывать
        </button>
      </div>
    </div>
    <div class="row">
      <span class="label">Редкость</span>
      <div class="chips">
        <button type="button" v-for="[value, label] in rarities" :key="value" :aria-pressed="rule.rarities.includes(value)" @click="rule.rarities = toggle(rule.rarities, value)">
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
        <button type="button" v-for="value in rule.classes" :key="value" :title="`Убрать: ${gearClassName(value)}`" @click="rule.classes = toggle(rule.classes, value)">
          {{ gearClassName(value) }} ×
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
      <label class="check"><input type="checkbox" :checked="rule.clean" @change="rule.clean = !rule.clean"> Без осквернённых</label>
      <div v-if="rule.action === 'Show'" class="row colors" role="group" aria-label="Цвет рамки">
        <span class="label">Цвет рамки</span>
        <button v-for="color in swatches" :key="color" type="button" class="swatch" :style="{ background: color }" :aria-label="`Цвет ${color}`" :aria-pressed="rule.color === color" @click="rule.color = color"></button>
        <label class="swatch custom" :class="{ chosen: !swatches.includes(rule.color) }" :style="swatches.includes(rule.color) ? undefined : { background: rule.color }" title="Свой цвет">+<input type="color" aria-label="Свой цвет рамки" :value="rule.color" @input="slide(rule, 'color', $event)"></label>
      </div>
    </div>
    <p>Ценные базы, подсвеченные ярче, выглядят как раньше, и «Скрывать» их не прячет.</p>
  </div>
</template>

<script setup lang="ts">
import type { BaseRule } from '../../shared/studio/base-rules.ts';

import { gearClasses, gearClassName, rarities } from '../../shared/studio/base-rules.ts';

// The form edits a draft. The panel saves it on «Применить».
const rule = defineModel<BaseRule>({ required: true });

const ranges = [
  { field: 'minLevel', label: 'Уровень предмета от', min: 1, max: 100 },
  { field: 'maxLevel', label: 'Уровень предмета до', min: 1, max: 100 },
  { field: 'quality', label: 'Качество от', min: 0, max: 20 },
  { field: 'sockets', label: 'Гнёзд от', min: 0, max: 4 },
] as const;

const swatches = ['#8fd3ff', '#79dbba', '#ffca8e', '#ff8fa3', '#c9a7ff', '#ffffff'];

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
}

function slide(target: BaseRule, field: keyof BaseRule, event: Event): void {
  if (event.target instanceof HTMLInputElement)
    Object.assign(target, { [field]: field === 'color' ? event.target.value : event.target.valueAsNumber });
}

function addClass(target: BaseRule, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement))
    return;

  const { value } = event.target;
  event.target.value = '';
  if (value)
    target.classes = value === 'all' ? [] : [...target.classes, value];
}
</script>

<style scoped>
.equipment { display: flex; flex-direction: column; gap: 12px; }
p { margin: 0; font-size: 12px; color: var(--muted); }
button { cursor: pointer; }
input[type="checkbox"] { accent-color: var(--accent-solid); inline-size: 16px; block-size: 16px; }
input[type="range"] { appearance: none; block-size: 22px; margin: 0; background: transparent; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { block-size: 6px; border-radius: 99px; background: linear-gradient(to right, var(--accent-solid) var(--fill), #1b2437 var(--fill)); }
input[type="range"]::-webkit-slider-thumb { appearance: none; inline-size: 18px; block-size: 18px; margin-block-start: -6px; border: 3px solid var(--accent-solid); border-radius: 50%; background: white; }
input[type="range"]::-moz-range-track { block-size: 6px; border-radius: 99px; background: var(--card); }
input[type="range"]::-moz-range-progress { block-size: 6px; border-radius: 99px; background: var(--accent-solid); }
input[type="range"]::-moz-range-thumb { inline-size: 12px; block-size: 12px; border: 3px solid var(--accent-solid); border-radius: 50%; background: white; }
.colors .label { inline-size: auto; }
.swatch { position: relative; inline-size: 26px; block-size: 26px; padding: 0; border: 2px solid transparent; border-radius: 50%; cursor: pointer; }
.swatch[aria-pressed="true"], .swatch.chosen { border-color: white; box-shadow: 0 0 0 2px var(--accent-solid); }
.custom { display: grid; place-items: center; background: var(--card); color: var(--muted); }
.custom input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.label { inline-size: 72px; color: var(--muted); font-size: 13px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips button { padding: 5px 12px; border: 1px solid var(--line-hover); border-radius: 99px; background: transparent; color: var(--muted); cursor: pointer; }
.chips button[aria-pressed="true"] { background: var(--accent-solid); border-color: transparent; color: white; }
.check { display: flex; align-items: center; gap: 7px; }
.ranges { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 24px; }
.ranges label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
select { max-inline-size: 240px; }
</style>
