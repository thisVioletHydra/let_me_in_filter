<template>
  <li>
    <span class="art" :class="'rank-' + mod.rank">
      <component :is="statIcon(mod.en)" :size="20" aria-hidden="true" />
      <i v-if="mod.rank">{{ mod.rank }}</i>
    </span>
    <p>
      <b>{{ mod.roll }}</b>
      <ModTerm :en="statName(mod.en)" :ru="[mod.name ?? mod.ru, mod.why].filter(Boolean).join('. ')" />
    </p>
    <RegexField compact :value="'&quot;' + mod.search.EN + '&quot;'" />
    <button class="trade-text" type="button" :title="'Скопировать для трейда «' + mod.en + '»'" :aria-label="'Скопировать для трейда «' + mod.en + '»'" @click="emit('copy', mod.en)">
      <component :is="copied ? Check : Copy" :size="16" />
    </button>
  </li>
</template>

<script setup lang="ts">
import { Check, Copy } from 'lucide-vue-next';
import { statIcon } from './stat-icon.ts';
import { statName } from './stat-name.ts';

import ModTerm from '../../shared/components/ModTerm.vue';
import RegexField from '../../shared/components/RegexField.vue';

interface TabletMod {
  en: string
  name?: string
  ru?: string
  rank?: number
  roll: string
  why?: string
  search: { EN: string }
}

defineProps<{ mod: TabletMod, copied: boolean }>();
const emit = defineEmits<{ copy: [text: string] }>();
</script>

<style scoped>
li { display:flex; align-items:center; gap:14px; padding:12px 14px; border-radius:20px; background:var(--card) }
.art { position:relative; display:grid; flex:none; place-items:center; width:44px; height:44px; border-radius:14px; background:#ffffff0f; color:var(--accent) }
.art i { position:absolute; top:-5px; right:-5px; width:18px; height:18px; border-radius:50%; background:var(--panel-raised); color:var(--text); font-size:11px; font-style:normal; font-weight:700; line-height:18px; text-align:center }
.art.rank-1 { background:#6b5326; color:#ffe2a3 }
.art.rank-2 { background:#5d3c2b; color:#ffc8a0 }
p { display:grid; flex:1; min-width:0; margin:0; font-size:12.5px; line-height:1.35; color:var(--muted) }
b { color:var(--text); font-size:15px }
.trade-text { display:grid; flex:none; place-items:center; width:40px; height:40px; border:0; border-radius:50%; padding:0; cursor:pointer; background:none; color:var(--muted) }
.trade-text:hover { color:var(--text); background:var(--card-hover) }
li :deep(.compact button) { background:#ffffff0f; color:var(--text) }
</style>
