<template>
  <li>
    <span v-if="mod.rank" class="rank" :class="'rank-' + mod.rank">{{ mod.rank }}</span>
    <div>
      <p>{{ mod.name ?? mod.ru }} <b>{{ mod.roll }}</b></p>
      <button class="trade-text" type="button" :title="'Скопировать для трейда «' + mod.en + '»'" @click="emit('copy', mod.en)">
        <code>{{ mod.en }}</code>
        <component :is="copied ? Check : Copy" :size="15" />
      </button>
      <small v-if="mod.why">{{ mod.why }}</small>
      <RegexField :value="'&quot;' + mod.search[language] + '&quot;'" />
    </div>
  </li>
</template>

<script setup lang="ts">
import { Check, Copy } from 'lucide-vue-next';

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
li { display:flex; align-items:flex-start; gap:14px; padding:14px 0; border-bottom:1px solid #2a3450 }
li > div { flex:1; min-width:0 }
p { margin:0 }
b { margin-left:6px; color:#8ab4f8 }
.trade-text { display:flex; align-items:center; gap:8px; justify-content:space-between; background:none; border:0; padding:6px 0; text-align:left; width:100%; min-height:32px; cursor:pointer; color:#a3b2cd }
.trade-text:hover { color:white }
.trade-text svg { flex:none }
code { overflow-wrap:anywhere; font-size:12px }
small { display:block; color:#c8d0e4; margin:0 0 7px }
.rank { flex:none; width:24px; height:24px; border-radius:50%; background:#2a3450; text-align:center; line-height:24px; font-size:12px; font-weight:700 }
.rank-1 { background:#6b5326; color:#ffe2a3 }
.rank-2 { background:#5d3c2b; color:#ffc8a0 }
</style>
