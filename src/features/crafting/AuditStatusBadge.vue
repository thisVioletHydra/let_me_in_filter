<template>
  <span class="audit-badge" :class="rule.approved ? 'approved' : rule.status" :data-approved="rule.approved" :data-status="rule.status">
    <CircleCheck v-if="rule.approved" :size="18" aria-hidden="true" />
    {{ auditStatusLabel(rule.status) }}
  </span>
</template>

<script setup lang="ts">
import type { AuditedRule } from './craft-rule-audit.ts';

import { CircleCheck } from 'lucide-vue-next';
import { auditStatusLabel } from './audit-labels.ts';

defineProps<{ rule: AuditedRule }>();
</script>

<style scoped>
.audit-badge { display: inline-flex; align-items: center; width: fit-content; gap: 5px; border: 1px solid var(--stroke); border-radius: 8px; padding: 4px 7px; background: var(--well); color: var(--muted); font-size: 11px; font-weight: 700; line-height: 1.35; }
.audit-badge svg { flex: none; }
.audit-badge.approved { background: #17382e; color: #a1e6bb; border-color: #3b7958; }
.audit-badge.supported { color: #b9d6fa; border-color: #426180; }
.audit-badge.needs_review { color: #f6d39c; border-color: #786141; }
.audit-badge.contradicted { color: var(--loss); border-color: #8c4a51; }
.audit-badge.obsolete { color: #b9b0c6; border-color: #514b60; }
</style>
