<template>
  <li>
    <span v-if="mod.rank" class="rank" :class="'rank-' + mod.rank">{{ mod.rank }}</span>
    <div>
      <p>
        <ModTerm :en="statName(mod.en)" :ru="[mod.name ?? mod.ru, mod.why].filter(Boolean).join('. ')" />
        <b>{{ mod.roll }}</b>
        <button class="trade-text" type="button" :title="'Скопировать для трейда «' + mod.en + '»'" :aria-label="'Скопировать для трейда «' + mod.en + '»'" @click="emit('copy', mod.en)">
          <component :is="copied ? Check : Copy" :size="14" />
        </button>
      </p>
      <RegexField :value="'&quot;' + mod.search[language] + '&quot;'" />
    </div>
  </li>
</template>

<script setup lang="ts">
import { Check, Copy } from 'lucide-vue-next';
import { statName } from './stat-name.ts';

import ModTerm from '../shared/ModTerm.vue';
import RegexField from '../shared/RegexField.vue';

type Language = 'EN' | 'RU';
interface TabletMod {
  en: string
  name?: string
  ru?: string
  rank?: number
  roll: string
  why?: string
  search: Record<Language, string>
}

defineProps<{ mod: TabletMod, language: Language, copied: boolean }>();
const emit = defineEmits<{ copy: [text: string] }>();
</script>

<style scoped>
li { display:flex; align-items:flex-start; gap:12px; padding:8px 0; border-bottom:1px solid #2a3450 }
li > div { flex:1; min-width:0 }
p { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:0 0 5px; font-size:13px }
b { color:#8ab4f8; white-space:nowrap }
.trade-text { display:grid; place-items:center; width:26px; height:26px; margin-left:auto; background:none; border:0; padding:0; cursor:pointer; color:#a3b2cd }
.trade-text:hover { color:white }
.rank { flex:none; width:24px; height:24px; border-radius:50%; background:#2a3450; text-align:center; line-height:24px; font-size:12px; font-weight:700 }
.rank-1 { background:#6b5326; color:#ffe2a3 }
.rank-2 { background:#5d3c2b; color:#ffc8a0 }
</style>
