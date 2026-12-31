<template>
  <details v-if="details" class="evidence">
    <summary>
      <ShieldCheck :size="18" aria-hidden="true" />
      <span>Источники и доказательства</span>
      <span class="badge" :data-level="research.level">{{ research.label }}</span>
      <ChevronDown class="chevron" :size="18" aria-hidden="true" />
    </summary>
    <div class="evidence-body">
      <p>{{ research.missing }}</p>
      <ol v-if="research.sources.length">
        <li v-for="source in research.sources" :key="source.url + source.by">
          <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.by }} <ExternalLink :size="14" aria-hidden="true" /></a>
          <div class="source-meta">
            <span>{{ kindLabel[source.kind] }}</span>
            <span v-if="source.date">{{ source.date }}</span>
          </div>
          <p v-if="source.evidence">{{ source.evidence }}</p>
        </li>
      </ol>
    </div>
  </details>
  <span v-else class="badge" :data-level="research.level" :title="research.missing">
    <ShieldCheck :size="14" aria-hidden="true" />{{ research.label }}
  </span>
</template>

<script setup lang="ts">
import type { Research } from './research.ts';

import { ChevronDown, ExternalLink, ShieldCheck } from 'lucide-vue-next';

defineProps<{ research: Research, details?: boolean }>();
const kindLabel = { general: 'Механика / данные', author: 'Опыт игрока', measure: 'Замер чистого дохода' };
</script>

<style scoped>
.badge { display:inline-flex; align-items:center; gap:5px; padding:5px 8px; border:1px solid var(--line-hover); border-radius:8px; color:var(--muted); background:var(--panel); font-size:11px; line-height:1.3; white-space:normal; max-width:100%; }
.badge[data-level="2"] { color:#ffc97a; }
.badge[data-level="3"] { color:#9fe8b0; }
.badge svg,.source-meta span { flex:none; }
.evidence { background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:0 16px; min-width:0; }
summary { display:flex; align-items:center; flex-wrap:wrap; gap:8px; padding:14px 0; font-weight:650; color:var(--text); cursor:pointer; list-style:none; min-height:44px; }
summary::-webkit-details-marker { display:none; }
summary>span:first-of-type { flex:1; min-width:110px; }
.chevron { flex:none; transition:transform .15s; }
details[open] .chevron { transform:rotate(180deg); }
.evidence-body { display:grid; gap:12px; padding-bottom:16px; }
.evidence-body p { margin:0; font-size:13px; line-height:1.55; overflow-wrap:anywhere; color:var(--muted); }
ol { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr)); gap:12px; padding:0; margin:0; list-style:none; background:none; border:none; }
li { display:grid; align-content:start; gap:7px; padding:12px; background:var(--well); border:1px solid var(--line); border-radius:10px; min-width:0; overflow-wrap:anywhere; }
a { display:inline-flex; align-items:center; gap:5px; color:var(--accent); font-weight:650; text-decoration:none; }
a svg { flex:none; }
.source-meta { display:flex; flex-wrap:wrap; gap:5px 10px; color:var(--muted); font-size:11px; }
</style>
