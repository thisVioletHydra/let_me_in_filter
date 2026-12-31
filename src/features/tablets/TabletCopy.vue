<template>
  <div v-if="query" class="copy">
    <div class="copy-head">
      <h2>Поиск табличек в тайнике</h2>
      <p>Вставь строку в поиск в тайнике Path of Exile 2.</p>
    </div>
    <div class="copy-controls">
      <div class="language-picker">
        <span>Язык игры</span>
        <div class="language" role="group" aria-label="Язык игры">
          <button type="button" :aria-pressed="language === 'EN'" @click="emit('language-change', 'EN')">EN</button>
          <button type="button" :aria-pressed="language === 'RU'" @click="emit('language-change', 'RU')">RU</button>
        </div>
      </div>
      <label v-if="type !== 'unique'" class="whole"><input v-model="whole" type="checkbox"> <span>Только 10+ оставшихся зарядов</span></label>
    </div>
    <div class="copy-result">
      <label for="tablet-query">Строка поиска</label>
      <textarea id="tablet-query" :value="activeQuery" readonly rows="3" spellcheck="false" dir="ltr" />
      <RegexField :value="activeQuery" tag="Копировать строку поиска" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GameLanguage } from '#shared/studio/game-language.ts';

import { computed } from 'vue';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { universalTabletQuery, wholeOnly } from './tablet-offers.ts';
import { uniqueTabletQuery } from './tablet-uniques.ts';

import data from './data/tablet-mods.json';
import RegexField from '#shared/components/RegexField.vue';

registerPhrases({
  'Поиск табличек в тайнике': 'Tablet stash search',
  'Вставь строку в поиск в тайнике Path of Exile 2.': 'Paste the string into your Path of Exile 2 stash search.',
  'Язык игры': 'Game language',
  'Только 10+ оставшихся зарядов': 'Only tablets with 10+ uses remaining',
  'Строка поиска': 'Search string',
  'Копировать строку поиска': 'Copy search string',
});

// Copy the exact active expression, including the existing remaining-uses condition.
const { type, language } = defineProps<{ type: string, language: GameLanguage }>();
const emit = defineEmits<{ 'language-change': [language: GameLanguage] }>();
const whole = defineModel<boolean>('whole', { default: false });
const query = computed(() => {
  if (type === 'unique') return { RU: uniqueTabletQuery('RU'), EN: uniqueTabletQuery('EN') };

  if (type === '') return { RU: universalTabletQuery('RU'), EN: universalTabletQuery('EN') };

  return data.guide.ranks.find(entry => entry.type === type)?.regex;
});
const activeQuery = computed(() => wholeOnly(query.value?.[language] ?? '', language, type !== 'unique' && whole.value));
</script>

<style scoped>
.copy { display: grid; gap: 12px; width: 100%; min-width: 0; padding: 16px; margin-bottom: 12px; border: 1px solid var(--stroke); border-radius: 18px; background: var(--card); }
.copy-head h2 { margin: 0; font-size: 16px; line-height: 1.4; }
.copy-head p { color: var(--muted); margin: 4px 0 0; font-size: 13px; }
.copy-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 20px; }
.language-picker { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--muted); }
.language { display: inline-flex; padding: 3px; gap: 3px; border-radius: 12px; background: var(--well); }
.language button { min-width: 44px; min-height: 44px; border: 0; border-radius: 9px; font: inherit; font-weight: 700; color: var(--text); cursor: pointer; background: none; }
.language button[aria-pressed=true] { background: var(--accent); color: var(--canvas); }
.whole { display: flex; align-items: center; gap: 8px; min-height: 44px; cursor: pointer; color: var(--text); font-size: 13px; }
.whole input { width: 18px; height: 18px; flex: none; accent-color: var(--accent); }
.copy-result { display: grid; min-width: 0; gap: 8px; }
.copy-result label { color: var(--muted); font-size: 12px; font-weight: 600; }
textarea { box-sizing: border-box; width: 100%; min-width: 0; padding: 8px 12px; resize: vertical; border: 1px solid var(--stroke); border-radius: 10px; color: var(--text); background: var(--well); font: 12px/1.5 ui-monospace, monospace; overflow-wrap: anywhere; }
.copy-result :deep(.regex-field button) { min-height: 44px; border-radius: 10px; background: var(--accent); color: var(--canvas); }
.copy-result :deep(.regex-field.done button) { background: #2f6b4a; color: white; }
@container (max-width: 700px) {
  .copy { padding: 12px; }
  .copy-result :deep(.regex-field) { display: flex; }
  .copy-result :deep(.regex-field button) { flex: 1; min-width: 0; }
}
</style>
