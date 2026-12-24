<template>
  <component :is="notes.length ? 'details' : 'div'" v-if="hidden || selectedHide" class="why" :class="{ visible: !hidden }" aria-live="polite">
    <component :is="notes.length ? 'summary' : 'div'" class="line">
      <strong>{{ headline }}</strong>
      <span v-if="actual">{{ ruleNumber ? 'правило №' + ruleNumber : 'своя настройка' }}</span>
      <span v-if="brief" class="brief">{{ brief }}</span>
      <ChevronDown v-if="notes.length" class="chevron" :size="14" aria-hidden="true" />
    </component>
    <ul v-if="notes.length">
      <li v-for="note in notes" :key="note">{{ note }}</li>
    </ul>
  </component>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { useDropScene } from '../../composables/use-drop-scene.ts';

import { ChevronDown } from 'lucide-vue-next';
import { computed } from 'vue';
import { command, conditions, tags } from '#filter/core/studio';

const props = defineProps<{ scene: ReturnType<typeof useDropScene>, selected: Rule }>();
const { draft, rules, sceneName, verdict, sample } = props.scene;
const actual = computed(() => rules.value.find((rule) => rule.id === verdict.value.rule.id));
const ruleNumber = computed(() => draft.value.rules.findIndex((rule) => rule.id === actual.value?.id) + 1);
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
// One short line for the plaque; the raw conditions stay under the disclosure.
const rarityNames: Record<string, string> = { Normal: 'обычные', Magic: 'волшебные', Rare: 'редкие', Unique: 'уникальные' };
const brief = computed(() => {
  const parts: string[] = [];
  let rest = 0;

  for (const line of notes.value) {
    const [name, ...words] = line.split(/\s+/u);
    const value = words.join(' ');
    const names = value.match(/"[^"]*"|[^\s="<>!]+/gu) ?? [];
    if (name === 'Rarity' && names.every((word) => word in rarityNames))
      parts.push(names.map((word) => rarityNames[word]).join(' и '));
    else if (name === 'Class')
      parts.push(names.length > 2 ? 'классов: ' + names.length : names.join(', ').replaceAll('"', ''));
    else if (name === 'ItemLevel')
      parts.push('уровень предмета ' + value.replace('<=', '≤').replace('>=', '≥'));
    else
      rest += 1;
  }

  if (rest)
    parts.push('ещё условий: ' + rest);

  return parts.join(', ');
});
</script>

<style scoped>
.why { --tone: var(--danger); grid-column: 1 / -1; min-inline-size: 0; margin-top: 6px; border: 1px solid color-mix(in srgb, var(--tone) 25%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--tone) 7%, transparent); color: var(--muted); font-size: 12px; line-height: 1.4; }
.why.visible { --tone: var(--success); }
.line { display: flex; align-items: center; min-inline-size: 0; padding: 7px 12px; white-space: nowrap; list-style: none; }
summary.line { cursor: pointer; }
summary.line::-webkit-details-marker { display: none; }
.why strong { display: inline-flex; align-items: center; gap: 7px; color: var(--tone); font-weight: 650; }
.why strong::before { content: ''; inline-size: 7px; block-size: 7px; border-radius: 50%; background: currentColor; }
.line span::before { content: '·'; margin-inline: 8px; color: var(--quiet); }
.line .brief { overflow: hidden; text-overflow: ellipsis; }
.chevron { flex: none; margin-inline-start: auto; padding-inline-start: 8px; box-sizing: content-box; color: var(--quiet); }
.why[open] .chevron { transform: scaleY(-1); }
.why ul { margin: 0; padding: 0 12px 9px 26px; list-style: none; overflow-wrap: anywhere; font-size: 11px; line-height: 1.6; }
</style>
