<template>
  <section v-if="hidden || selectedHide || boundary" class="why" :class="{ visible: !hidden }" aria-live="polite">
    <h3>{{ verdict.unresolved.length ? 'Предварительно · ' : '' }}{{ hidden ? 'Скрыто' : 'Видно' }} в зоне {{ sample.areaLevel }}{{ actual ? ' · правило №' + (index + 1) : ' · по умолчанию' }}</h3>
    <p v-if="actual">{{ explanation }}</p>
    <p v-else>Ни одно проверенное правило не подошло.</p>
    <p v-if="!testDrop && selected.id !== actual?.id">
      На сцене показано выбранное правило №{{ selectedNumber }}. {{ !selected.enabled ? 'Оно выключено.' : 'Для этой зоны сработало другое правило.' }}
    </p>
    <div v-if="boundary" class="compare">
      <span>Сравнить зоны</span>
      <button v-for="step in boundary" :key="step.level" type="button" :aria-pressed="testDrop && sample.areaLevel === step.level" @click="check(step.level)">
        {{ step.level }} · {{ step.hide ? 'скрыто' : 'видно' }}
      </button>
    </div>
    <button v-else-if="!testDrop" class="text-button" @click="check(sample.areaLevel)">Показать результат в зоне {{ sample.areaLevel }}</button>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/studio';
import type { useDropScene } from '../use-drop-scene.ts';

import { computed } from 'vue';
import { command, conditions, tags } from '#filter/studio';

const props = defineProps<{ scene: ReturnType<typeof useDropScene>, selected: Rule }>();
const { draft, sceneName, verdict, sample, testDrop, previewAt } = props.scene;
const index = computed(() => draft.value.rules.findIndex((rule) => rule.id === verdict.value.rule.id));
const actual = computed(() => draft.value.rules[index.value]);
const selectedNumber = computed(() => draft.value.rules.indexOf(props.selected) + 1);
const selectedHide = computed(() => props.selected.header.startsWith('Hide'));
const hidden = computed(() => verdict.value.rule.header.startsWith('Hide'));
const boundary = computed(() => {
  const source = actual.value ?? props.selected;
  const limit = /^(?:>=|<)\s*(\d+)$/u.exec(command(source, 'AreaLevel'));
  if (limit === null)
    return undefined;

  const level = Number(limit[1]);
  if (level < 2 || level > 100)
    return undefined;

  const steps = [level - 1, level].map((area) => {
    const result = previewAt(area);

    return { level: area, hide: result.rule.header.startsWith('Hide'), uncertain: result.unresolved.length > 0 };
  });

  return steps.some((step) => step.uncertain) || steps[0].hide === steps[1].hide ? undefined : steps;
});
const explanation = computed(() => {
  const rule = actual.value;
  if (rule === undefined)
    return '';

  const area = /^(>=|<)\s*(\d+)$/u.exec(command(rule, 'AreaLevel'));
  const action = hidden.value ? 'скрывает' : 'показывает';
  const group = rule.header.includes('# Progression: Basic currency') || rule.header.includes('# Basic currency');
  const threshold = area ? (area[1] === '>=' ? 'с ' + area[2] + '-го уровня зоны' : 'до ' + (Number(area[2]) - 1) + '-го уровня зоны включительно') : '';
  const other = conditions(rule).map((line) => line.trim()).filter((line) => {
    return !line.startsWith('BaseType ') && !(area && line.startsWith('AreaLevel ')) && !(group && line.startsWith('Class '));
  });
  const reason = ['Фильтр', action, sceneName.value, threshold].filter(Boolean).join(' ') + '.';
  const details = other.length ? ' Совпали условия: ' + other.join(' · ') + '.' : '';
  const price = group && tags(rule, 'BaseType').includes(sceneName.value) ? ' Это фиксированный порог для группы валют. Цена на него не влияет.' : '';

  return reason + details + price;
});

function check(level: number) {
  sample.areaLevel = level;
  testDrop.value = true;
}
</script>

<style scoped>
.why { grid-column: 1 / -1; margin-top: 5px; padding: 10px 12px; border-radius: 8px; border-left: 3px solid var(--danger); background: #35212c; color: var(--danger); overflow-wrap: anywhere; }
.why.visible { background: #19332f; border-color: var(--success); color: var(--success); }
.why h3 { font-size: 14px; }
.why p { font-size: 13px; line-height: 1.45; margin-top: 4px; color: var(--text); }
.compare { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 9px; font-size: 12px; }
.compare span { color: var(--muted); margin-right: 4px; }
.compare button { background: var(--well); padding: 6px 10px; border: 1px solid var(--line-hover); border-radius: 6px; color: var(--text); }
.compare button:hover, .compare button[aria-pressed=true] { border-color: currentColor; color: inherit; }
</style>
