<template>
  <section class="property verdict" aria-label="Проверка видимости">
    <h3>Проверка в зоне</h3>
    <p class="simulation-note">Симуляция текущего черновика. Она не изменяет правило и не показывает состояние опубликованного фильтра.</p>
    <strong>{{ sceneName }}</strong>
    <label>Уровень зоны для проверки <output>{{ sample.areaLevel }}</output>
      <input v-model.number="sample.areaLevel" type="range" min="1" max="100" aria-label="Уровень зоны для проверки">
    </label>
    <div class="result" :class="{ hiddenDrop: hidden }" aria-live="polite">
      <b>{{ hidden ? 'Скрыто' : 'Показано' }}</b>
      <span>{{ !matched ? 'По умолчанию' : ruleNumber ? 'Правило №' + ruleNumber : 'Доп. правило' }}<template v-if="verdict.unresolved.length"> · предварительно</template></span>
    </div>
    <p v-if="matched">
      {{ explanation }}
    </p>
    <p v-else>Ни одно правило не совпало.</p>
    <p v-if="!selected.enabled">Выбранное правило выключено.</p>
    <p v-else-if="matched && matched.id !== selected.id && !verdict.overrides.includes(selected.id)">
      {{ index < selectedIndex ? 'Более раннее правило остановило проверку.' : 'Условия выбранного правила не совпали.' }}
    </p>
    <p v-if="verdict.unresolved.length">Предварительно · не удалось проверить {{ verdict.unresolved.length }} правил.</p>
    <button class="text-button" type="button" @click="testDrop = !testDrop; emit('preview')">
      {{ testDrop ? 'Вернуться к виду правила' : 'Показать результат на сцене' }}
    </button>
    <details>
      <summary>Условия выбранного правила</summary>
      <div v-for="(line, position) in conditions(selected)" :key="position" class="condition">
        <span>{{ line.trim().split(' ')[0] }}</span>
        <span>{{ describe(line) }}</span>
      </div>
      <p v-if="!conditions(selected).length">Подходит для любых предметов.</p>
    </details>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio.ts';
import type { useDropScene } from './use-drop-scene.ts';

import { computed } from 'vue';
import { command, conditions, tags } from '#filter/core/studio.ts';

const emit = defineEmits<{ preview: [] }>();
const props = defineProps<{ scene: ReturnType<typeof useDropScene>, selected: Rule }>();
const { draft, rules, sceneName, sample, testDrop, verdict } = props.scene;
const index = computed(() => rules.value.findIndex((rule) => rule.id === verdict.value.rule.id));
const selectedIndex = computed(() => rules.value.findIndex((rule) => rule.id === props.selected.id));
const matched = computed(() => rules.value[index.value]);
// Editor numbering stays as in the rule list. Added rules have no number there.
const ruleNumber = computed(() => draft.value.rules.findIndex((rule) => rule.id === matched.value?.id) + 1);
const hidden = computed(() => verdict.value.rule.header.startsWith('Hide'));
const explanation = computed(() => {
  const rule = matched.value;
  if (rule === undefined)
    return '';

  const area = command(rule, 'AreaLevel');
  const stack = command(rule, 'StackSize');

  return [area && 'Уровень зоны ' + area, stack && 'Стопка ' + stack].filter(Boolean).join(' · ') || 'Правило без ограничения по уровню зоны.';
});

function describe(line: string) {
  const bases = tags(props.selected, 'BaseType');
  if (line.trim().startsWith('BaseType') && bases.length > 2)
    return bases.includes(sceneName.value) ? sceneName.value + ' и ещё ' + (bases.length - 1) : bases.length + ' предметов';

  return line.trim().replace(/^\S+\s*/u, '');
}
</script>

<style scoped>
.verdict { font-size: 12px; overflow-wrap: anywhere; }
.verdict strong { display: block; font-size: 14px; }
.verdict label, .result, .condition { display: flex; justify-content: space-between; gap: 6px; }
.verdict label { flex-wrap: wrap; margin: 12px 0; color: var(--muted); }
.verdict input { width: 100%; margin: 0; }
.verdict output { color: var(--accent); font-weight: 700; }
.result { background: #19332f; color: var(--success); padding: 8px; border-radius: 6px; }
.hiddenDrop { background: #402530; color: var(--danger); }
.simulation-note { line-height: 1.5; margin: 0 0 8px; }
.verdict button { margin: 9px 0; min-height: 36px; }
.verdict summary { cursor: pointer; padding: 9px 0; border-top: 1px solid var(--line); }
.condition { font-size: 11px; padding: 4px 0; color: var(--muted); }
.condition span:last-child { text-align: end; color: var(--text); }
</style>
