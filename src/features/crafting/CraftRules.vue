<template>
  <section class="rules page-body">
    <header class="page-head">
      <h1>{{ label('Правила крафта', 'Crafting rules') }}</h1>
      <button type="button" @click="emit('back')">{{ label('← Все предметы', '← All items') }}</button>
    </header>
    <nav class="rule-views" :aria-label="label('Представление правил', 'Rules view')">
      <button type="button" :aria-pressed="view !== 'contracts'" @click="view = ''"><ListChecks :size="16" aria-hidden="true" />{{ label('Таблица правил', 'Rules table') }}</button>
      <button type="button" :aria-pressed="view === 'contracts'" @click="view = 'contracts'"><GitFork :size="16" aria-hidden="true" />{{ label('Схема контрактов', 'Contract map') }}</button>
    </nav>
    <CraftContractGraph v-if="view === 'contracts'" :sprite-for="spriteFor" />
    <template v-else>
    <div class="audit-intro">
      <div>
        <p class="lead">{{ label('Проверка правил PoE 2 · текущий патч', 'PoE 2 rule audit · current patch') }} <strong>{{ auditManifest.currentPatch }}</strong></p>
        <p class="audit-caption">{{ label('Оценка −10…+10 относится к исходному утверждению, это не шанс успеха. Зелёный APPROVED означает прямое подтверждение текущим патчем. Уточнение ещё не означает APPROVED.', 'The score −10 to +10 applies to the original claim, not a probability. Green APPROVED means direct current confirmation. A correction is not automatically APPROVED.') }}</p>
      </div>
      <div class="audit-actions"><a class="export-link button" :href="exportUrl" target="_blank" rel="noopener noreferrer"><FileJson :size="18" aria-hidden="true" />{{ label('JSON для ИИ', 'AI-readable JSON') }}<ExternalLink :size="14" aria-hidden="true" /></a>
        <DeprecatedMechanics />
      </div>
    </div>
    <div class="audit-totals">
      <span><strong>{{ auditedRules.length }}</strong> {{ label('правил', 'rules') }}</span>
      <span><strong>{{ approvedCount }}</strong> APPROVED</span>
      <span>{{ label('Нумерация не меняется при фильтрации', 'Numbers stay stable when filtering') }}</span>
    </div>
    <CraftOdds />
    <div class="audit-filters">
      <label class="audit-search"><Search :size="18" aria-hidden="true" /><input v-model="query" type="search" :placeholder="label('Правило, предмет или #номер', 'Rule, item or #number')" :aria-label="label('Поиск правил', 'Search rules')"></label>
      <label class="audit-filter"><span>{{ label('Статус', 'Status') }}</span><select v-model="status">
        <option value="all">{{ label('Все статусы', 'All statuses') }}</option>
        <option v-for="value in auditStatuses" :key="value" :value="value">{{ auditStatusLabel(value) }} ({{ counts[value] }})</option>
      </select></label>
      <span class="audit-count" aria-live="polite">{{ filtered.length }} / {{ auditedRules.length }}</span>
    </div>
    <p v-if="!filtered.length" class="no-results">{{ label('Нет правил с такими параметрами поиска.', 'No rules match your search.') }} <button type="button" @click="query = ''; status = 'all'">{{ label('Сбросить фильтры', 'Reset filters') }}</button></p>
    <div v-else-if="compact" class="rule-list">
      <section v-for="[group, rules] in groups" :key="rules[0]?.id">
        <h2>{{ group }}</h2>
        <details v-for="rule in rules" :key="rule.id" class="rule-card" :data-rule="rule.id" :data-number="rule.number" :data-status="rule.status">
          <summary>
            <span class="rule-number">#{{ rule.number }}</span>
            <span class="summary-main">
              <strong><ItemText :text="previewText(rule)" :aliases="ruleItemAliases(rule.id)" passive /></strong>
              <span v-if="rule.correctedText" class="correction-preview"><b>{{ label('Уточнение', 'Correction') }}:</b> <ItemText :text="correction(rule)" :aliases="ruleItemAliases(rule.id)" passive /></span>
              <span class="summary-meta"><AuditStatusBadge :rule="rule" /><span class="score" :data-score="rule.confidence">{{ label('Оценка', 'Score') }} {{ formatConfidence(rule.confidence) }}</span></span>
            </span>
            <ChevronDown :size="18" class="chevron" aria-hidden="true" />
          </summary>
          <div class="details">
            <p><ItemText :text="rule.originalText" :aliases="ruleItemAliases(rule.id)" /><br v-if="forgeExamples(rule.id)">
              <small v-if="forgeExamples(rule.id)" class="family-examples">{{ label('Примеры базового тира', 'Base-tier examples') }}: <ItemText text="Crimson Iron · Scarlet Hide · Vermilion Gold" /></small></p>
            <div v-if="rule.correctedText" class="correction"><strong>{{ label('Уточнённая формулировка по результатам аудита', 'Audit correction') }}</strong><ItemText :text="correction(rule)" :aliases="ruleItemAliases(rule.id)" /></div>
            <dl class="audit-date">
              <dt>{{ label('Патч', 'Patch') }}</dt><dd>{{ rule.patch === 'unknown' ? label('Неизвестен', 'Unknown') : rule.patch }}</dd>
              <dt>{{ label('Дата проверки', 'Checked') }}</dt><dd><time v-if="rule.checked" :datetime="rule.checked">{{ rule.checked }}</time><span v-else>{{ label('Не проверено', 'Not checked') }}</span></dd>
            </dl>
            <AuditEvidencePanel :rule="rule" />
          </div>
        </details>
      </section>
    </div>
    <table v-else class="audit-table">
      <thead>
        <tr><th scope="col">#</th><th scope="col">{{ label('Правило', 'Rule') }}</th><th scope="col">{{ label('Статус', 'Status') }}</th><th scope="col">{{ label('Оценка', 'Score') }}</th><th scope="col">{{ label('Патч / дата', 'Patch / date') }}</th><th scope="col">{{ label('Доказательства', 'Evidence') }}</th></tr>
      </thead>
      <tbody v-for="[group, rules] in groups" :key="rules[0]?.id">
        <tr class="group"><th scope="rowgroup" colspan="6">{{ group }}</th></tr>
        <tr v-for="rule in rules" :key="rule.id" :data-rule="rule.id" :data-number="rule.number" :data-status="rule.status">
          <th scope="row" class="rule-number">#{{ rule.number }}</th>
          <td><ItemText :text="rule.originalText" :aliases="ruleItemAliases(rule.id)" /><br v-if="forgeExamples(rule.id)">
              <small v-if="forgeExamples(rule.id)" class="family-examples">{{ label('Примеры базового тира', 'Base-tier examples') }}: <ItemText text="Crimson Iron · Scarlet Hide · Vermilion Gold" /></small><div v-if="rule.correctedText" class="correction"><strong>{{ label('Уточнённая формулировка', 'Audit correction') }}</strong><ItemText :text="correction(rule)" :aliases="ruleItemAliases(rule.id)" /></div></td>
          <td><AuditStatusBadge :rule="rule" /></td>
          <td class="score" :data-score="rule.confidence">{{ formatConfidence(rule.confidence) }}</td>
          <td class="patch"><strong>{{ rule.patch === 'unknown' ? '—' : rule.patch }}</strong><time v-if="rule.checked" :datetime="rule.checked">{{ rule.checked }}</time><span v-else>{{ label('Не проверено', 'Not checked') }}</span></td>
          <td>
            <details class="source-details">
              <summary>{{ label('Источники', 'Sources') }} ({{ rule.evidence.length }})</summary>
              <AuditEvidencePanel :rule="rule" />
            </details>
          </td>
        </tr>
      </tbody>
    </table>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { AuditedRule, AuditStatus } from './craft-rule-audit.ts';

import { ChevronDown, ExternalLink, FileJson, GitFork, ListChecks, Search } from 'lucide-vue-next';
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from 'vue';
import { english } from '#i18n/locale.ts';
import { auditedRules, auditManifest, auditStatuses } from './craft-rule-audit.ts';
import { auditStatusLabel, formatConfidence, label } from './audit-labels.ts';
import { ruleItemAliases } from './rule-item-aliases.ts';
import { ruleSummary } from './rules-summary.ts';

import ItemText from '#shared/components/ItemText.vue';
import AuditEvidencePanel from './AuditEvidencePanel.vue';
import AuditStatusBadge from './AuditStatusBadge.vue';
import CraftOdds from './CraftOdds.vue';
import DeprecatedMechanics from './DeprecatedMechanics.vue';

const CraftContractGraph = defineAsyncComponent(() => import('./CraftContractGraph.vue'));
defineProps<{ spriteFor: (name: string) => string | undefined }>();
const view = defineModel<string>({ default: '' });
const emit = defineEmits<{ back: [] }>();
const query = ref('');
const status = ref<AuditStatus | 'all'>('all');
const exportUrl = import.meta.env.BASE_URL + 'craft-rule-audit.json';
const approvedCount = auditedRules.filter(rule => rule.approved).length;
const counts = Object.fromEntries(auditStatuses.map(value => [value, auditedRules.filter(rule => rule.status === value).length]));
const correction = (rule: AuditedRule) => (english && rule.correctedTextEn ? rule.correctedTextEn : rule.correctedText) ?? '';
const forgeExamples = (id: string) => id === 'forgemark' || id === 'forgemark-desecrated';
const previewText = (rule: AuditedRule) => ruleSummary(rule.id, rule.originalText, english);
const filtered = computed(() => {
  const term = query.value.trim().toLowerCase();

  return auditedRules.filter(rule => (status.value === 'all' || rule.status === status.value)
    && (!term || [rule.id, rule.group, rule.originalText, rule.correctedText ?? '', rule.note, rule.correctedTextEn ?? '', ruleSummary(rule.id, rule.text, english), '#' + rule.number].some(text => text.toLowerCase().includes(term))));
});
// Group only adjacent rows so original ordinal order stays visible in the table.
const groups = computed(() => {
  const sections: [string, AuditedRule[]][] = [];

  for (const rule of filtered.value) {
    const last = sections.at(-1);
    if (last?.[0] === rule.group)
      last[1].push(rule);
    else
      sections.push([rule.group, [rule]]);
  }

  return sections;
});
const media = matchMedia('(max-width: 1150px)');
const compact = ref(media.matches);
const resize = () => compact.value = media.matches;
media.addEventListener('change', resize);
onBeforeUnmount(() => media.removeEventListener('change', resize));
</script>

<style scoped src="./craft-rules-audit.css"></style>
