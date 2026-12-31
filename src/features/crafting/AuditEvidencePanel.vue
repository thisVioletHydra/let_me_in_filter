<template>
  <div class="audit-evidence">
    <p v-if="rule.note" class="finding">{{ english && rule.noteEn ? rule.noteEn : rule.note }}</p>
    <p v-if="rule.approvalBlocked" class="warning">{{ label('APPROVED снят: нет прямых доказательств для текущего патча.', 'APPROVED withheld: no qualifying direct evidence for the current patch.') }}</p>
    <h4>{{ label('Доказательства проверки', 'Audit evidence') }}</h4>
    <ul v-if="rule.evidence.length" class="evidence-list">
      <li v-for="(source, index) in rule.evidence" :key="index">
        <span class="evidence-kind">{{ evidenceKindLabel(source.kind) }}</span>
        <a v-if="isHttps(source.url)" :href="source.url" target="_blank" rel="noopener noreferrer">{{ host(source.url) }} <ExternalLink :size="12" aria-hidden="true" /></a>
        <span v-else class="local-source">{{ source.url || label('Без ссылки', 'No link') }}</span>
        <p>{{ english && source.detailEn ? source.detailEn : source.detail }}</p>
      </li>
    </ul>
    <p v-else class="muted">{{ label('Нет доказательств независимой проверки.', 'No independent audit evidence.') }}</p>
    <details v-if="rule.originalSources.length" class="legacy">
      <summary>{{ label('Прежние источники (не считаются доказательством)', 'Legacy sources (not audit evidence)') }}</summary>
      <ul>
        <li v-for="source in rule.originalSources" :key="source">
          <a v-if="isHttps(source)" :href="source" rel="noopener noreferrer" target="_blank">{{ host(source) }}</a>
          <span v-else class="local-source">{{ source }}</span>
        </li>
      </ul>
    </details>
  </div>
</template>

<script setup lang="ts">
import type { AuditedRule } from './craft-rule-audit.ts';

import { ExternalLink } from 'lucide-vue-next';
import { english } from '#i18n/locale.ts';
import { isHttps } from './craft-rule-audit.ts';
import { evidenceKindLabel, label } from './audit-labels.ts';


defineProps<{ rule: AuditedRule }>();
const host = (url: string) => new URL(url).hostname.replace(/^(?:www|beta)\./u, '');
</script>

<style scoped>
.audit-evidence { min-width: 0; line-height: 1.5; overflow-wrap: anywhere; color: var(--text); font-size: 12px; }
.audit-evidence h4 { margin: 12px 0 6px; font-size: 12px; color: var(--muted); }
.audit-evidence p { margin: 0 0 6px; }
.audit-evidence .finding { font-size: 13px; }
.audit-evidence .warning { color: var(--gold); }
.audit-evidence .muted, .previous, .local-source { color: var(--muted); }
.audit-evidence ul { padding: 0; margin: 0; list-style: none; }
.audit-evidence li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 7px; padding: 6px 0; border-bottom: 1px solid var(--stroke); }
.audit-evidence li p { width: 100%; margin: 0; }
.audit-evidence li a { display: inline-flex; align-items: center; gap: 3px; color: var(--accent); text-underline-offset: 2px; }
.audit-evidence .evidence-kind { color: var(--muted); font-weight: 650; }
.audit-evidence .legacy { margin-top: 12px; color: var(--muted); }
.legacy summary { cursor: pointer; padding: 6px 0; }
@media (max-width: 800px) { .audit-evidence li a, .legacy summary { min-height: 44px; align-items: center; } }
</style>
