<template>
  <section class="bases">
    <header>
      <div>
        <h1>Мои базы</h1>
        <p>Свои правила для экипировки. Сохраняются в этом браузере сразу и попадают в скачанный .filter.</p>
      </div>
      <button class="button" @click="emit('back')">
        ← Все предметы
      </button>
    </header>

    <p v-if="!baseRules.length" class="empty">
      Пока своих правил нет, фильтр стандартный. Добавь правило, например «все белые сапоги от 82 уровня».
    </p>

    <article v-for="rule in baseRules" :key="rule.id" :class="{ off: !rule.enabled }">
      <div class="row top">
        <label class="check"><input type="checkbox" :checked="rule.enabled" @change="patch(rule, { enabled: !rule.enabled })"> Включено</label>
        <div class="chips" role="group" aria-label="Действие">
          <button :aria-pressed="rule.action === 'Show'" @click="patch(rule, { action: 'Show' })">
            Показывать
          </button>
          <button :aria-pressed="rule.action === 'Hide'" @click="patch(rule, { action: 'Hide' })">
            Скрывать
          </button>
        </div>
        <button class="text-button remove" @click="save(baseRules.filter((entry) => entry.id !== rule.id))">
          Удалить
        </button>
      </div>
      <strong>{{ summary(rule) }}</strong>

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
          <input type="range" :min="range.min" :max="range.max" :value="rule[range.field]" @input="slide(rule, range.field, $event)">
        </label>
      </div>

      <div class="row">
        <label class="check"><input type="checkbox" :checked="rule.clean" @change="patch(rule, { clean: !rule.clean })"> Без осквернённых</label>
        <label v-if="rule.action === 'Show'" class="check">Цвет рамки <input type="color" :value="rule.color" @input="slide(rule, 'color', $event)"></label>
      </div>
    </article>

    <button class="button primary add" @click="save([...baseRules, newBaseRule(Math.max(0, ...baseRules.map((rule) => rule.id)) + 1)])">
      + Добавить правило
    </button>
    <p class="note">
      Ценные базы, которые фильтр уже подсвечивает ярче, выглядят как раньше, и правило «Скрывать» их не прячет. Правила проверяются сверху вниз. Проверить результат можно в «Редакторе правил»: вставь предмет через «Экстрактор».
    </p>
  </section>
</template>

<script setup lang="ts">
import type { BaseRule } from '../../studio/base-rules.ts';

import { baseRules, gearClasses, newBaseRule, rarities, saveBaseRules } from '../../studio/base-rules.ts';

const emit = defineEmits<{ back: [] }>();

const ranges = [
  { field: 'minLevel', label: 'Уровень предмета от', min: 1, max: 100 },
  { field: 'maxLevel', label: 'Уровень предмета до', min: 1, max: 100 },
  { field: 'quality', label: 'Качество от', min: 0, max: 20 },
  { field: 'sockets', label: 'Гнёзд от', min: 0, max: 4 },
] as const;

function save(rules: BaseRule[]): void {
  saveBaseRules(rules);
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
.bases { grid-column: 2 / -1; overflow: auto; padding: 24px; display: flex; flex-direction: column; gap: 14px; min-inline-size: 0; }
header { display: flex; justify-content: space-between; gap: 16px; align-items: start; }
h1 { margin: 0 0 4px; }
p { margin: 0; color: var(--muted); max-inline-size: 70ch; }
article { display: flex; flex-direction: column; gap: 12px; flex-shrink: 0; max-inline-size: 860px; padding: 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel-raised); }
article.off > :not(.top) { opacity: 0.45; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.label { inline-size: 72px; color: var(--muted); font-size: 13px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips button { padding: 5px 12px; border: 1px solid var(--line-hover); border-radius: 99px; background: transparent; color: var(--muted); cursor: pointer; }
.chips button[aria-pressed="true"] { background: var(--accent-solid); border-color: transparent; color: white; }
.remove { margin-inline-start: auto; }
.check { display: flex; align-items: center; gap: 7px; }
.ranges { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 24px; }
.ranges label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.add { align-self: start; }
select { max-inline-size: 240px; }
@media (max-width: 800px) {
  .bases { grid-column: 1 / -1; padding: 12px; }
}
</style>
