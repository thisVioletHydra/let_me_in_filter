<template>
  <section v-if="hidden || selectedHide" class="why" :class="{ visible: !hidden }" :title="explanation" aria-live="polite">
    <strong>{{ headline }}</strong>
    <span v-if="actual">{{ ruleNumber ? 'правило №' + ruleNumber : 'своя настройка' }}</span>
    <span v-for="note in notes" :key="note">{{ note }}</span>
    <span v-if="!testDrop && selected.id !== actual?.id" class="scene-note">на сцене №{{ selectedNumber }}{{ selected.enabled ? '' : ' · выкл.' }}</span>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { useDropScene } from '../../composables/use-drop-scene.ts';

import { computed } from 'vue';
import { command, conditions, tags } from '#filter/core/studio';

const props = defineProps<{ scene: ReturnType<typeof useDropScene>, selected: Rule }>();
const { draft, rules, sceneName, verdict, sample, testDrop } = props.scene;
const actual = computed(() => rules.value.find((rule) => rule.id === verdict.value.rule.id));
const ruleNumber = computed(() => draft.value.rules.findIndex((rule) => rule.id === actual.value?.id) + 1);
const selectedNumber = computed(() => draft.value.rules.indexOf(props.selected) + 1);
const selectedHide = computed(() => props.selected.header.startsWith('Hide'));
const hidden = computed(() => verdict.value.rule.header.startsWith('Hide'));
const areaLimit = computed(() => {
  const limit = actual.value ? /^(>=|<)\s*(\d+)$/u.exec(command(actual.value, 'AreaLevel')) : null;

  return limit ? { from: limit[1] === '>=', level: Number(limit[2]) } : undefined;
});
const basicCurrency = computed(() => actual.value !== undefined && /# (?:Progression: )?Basic currency/u.test(actual.value.header));
const headline = computed(() => {
  const draftNote = verdict.value.unresolved.length ? 'Предварительно · ' : '';
  const limit = areaLimit.value;
  if (actual.value === undefined)
    return `${draftNote}Ни одно правило не подошло`;

  if (hidden.value)
    return draftNote + (limit?.from ? `Скрыто с ${limit.level}-й зоны` : `Скрыто в зоне ${sample.areaLevel}`);

  return draftNote + (limit && !limit.from ? `Видно до ${limit.level - 1}-й зоны` : `Видно в зоне ${sample.areaLevel}`);
});
const notes = computed(() => {
  const rule = actual.value;
  if (rule === undefined)
    return [];

  const other = conditions(rule).map((line) => line.trim()).filter((line) => {
    return !line.startsWith('BaseType ') && !line.startsWith('AreaLevel ') && !(basicCurrency.value && line.startsWith('Class '));
  });
  const fixed = basicCurrency.value && tags(rule, 'BaseType').includes(sceneName.value) ? ['порог группы валют, цена не влияет'] : [];

  return [...other, ...fixed];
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
</script>

<style scoped>
.why { --tone: var(--danger); grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 0; margin-top: 6px; padding: 5px 12px; border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--tone) 9%, transparent); color: var(--muted); font-size: 12px; line-height: 1.4; }
.why.visible { --tone: var(--success); }
.why strong { display: inline-flex; align-items: center; gap: 7px; color: var(--tone); font-weight: 650; }
.why strong::before { content: ''; inline-size: 7px; block-size: 7px; border-radius: 50%; background: currentColor; }
.why > span::before { content: '·'; margin-inline: 8px; color: var(--quiet); }
.why .scene-note { margin-inline-start: auto; color: var(--quiet); }
.why .scene-note::before { content: none; }
</style>
