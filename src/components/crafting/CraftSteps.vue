<template>
  <div class="heading"><h3>Порядок крафта · {{ steps.length }} {{ steps.length === 5 ? 'шагов' : 'шага' }}</h3><small>Нажми на материал, чтобы скопировать</small></div>
  <ol>
    <li v-for="([item, label, hint], index) in steps" :key="label" :class="{ conditional: successFrom !== undefined && index >= successFrom }">
      <small>0{{ index + 1 }}</small>
      <div v-if="item" class="stack">
        <button v-for="part in parts(item)" :key="part" class="material" @click="emit('copy', local(part))">
          <img draggable="false" :src="spriteFor(part)" alt=""><span>{{ local(part) }}<small v-if="snapshot">≈ {{ div(price(part)) }}</small></span><Copy />
        </button>
      </div>
      <div v-else-if="index === 1" class="material"><Scan />Отбор</div>
      <div v-else class="material"><Hammer />{{ language === 'EN' ? 'Reforging Bench' : 'Верстак для перековки' }}</div>
      <div><small v-if="index === successFrom" class="gate">ТОЛЬКО ЕСЛИ ВЫПАЛО IMMUNE TO CHILL</small><strong>{{ label }}</strong><p v-if="label !== 'Отбор жезлов'">{{ hint }}</p></div>
      <CraftSieve v-if="label === 'Отбор жезлов'" class="wide" name="white" :language="language"
        note="Зажми Alt, чтобы отличить суффиксы. Мусор продай или отложи. Запиши, сколько жезлов прошло." />
      <CraftSieve v-if="index === 0 && sieveFirst" class="wide" :name="sieveFirst" :language="language" />
    </li>
  </ol>
</template>

<script setup lang="ts">
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { Copy, Hammer, Scan } from 'lucide-vue-next';
import { div, parts, price } from '../../studio/crafting/materials.ts';
import { local as translate } from './material-name.ts';

import CraftSieve from './CraftSieve.vue';

const props = defineProps<{
  steps: string[][]
  language: ClientLanguage
  snapshot: boolean
  spriteFor: (name: string) => string | undefined
  successFrom?: number
  sieveFirst?: string
}>();
const emit = defineEmits<{ copy: [text: string] }>();

function local(item: string) {
  return translate(item, props.language);
}
</script>

<style scoped>
.heading,.material { display:flex; gap:10px; align-items:center }
.heading { justify-content:space-between; flex-wrap:wrap }
h3 { font-size:18px; margin:0 }
small { font-size:13px; color:#adbed5 }
.material span small { display:block; margin-top:3px }
.material { max-width:100%; overflow-wrap:anywhere; font:inherit }
button { cursor:pointer }
button:hover { background:#31435e; border-color:#83bdfc }
svg { width:17px; height:17px; flex:none }
p { margin:6px 0; color:#c6d2e6; max-width:82ch }
.stack { display:grid; gap:8px; min-width:0 }
ol { padding:0; margin:14px 0 }
li { display:grid; grid-template-columns:24px minmax(185px,28%) 1fr; gap:16px; align-items:start; padding:21px 0; border-top:1px solid #2a3950 }
li>small,li>div>small { margin-top:13px }
li .wide { grid-column:2 / -1 }
li.conditional { border-top-color:#37655e }
li .gate { display:block; margin:0 0 7px; color:#8be2c0; font-size:12px; font-weight:700 }
.material { color:#ffdaa1; font-size:14px; text-align:left; padding:8px 10px; background:#302921; border:1px solid #655039; border-radius:12px }
.material img { width:38px; height:38px; object-fit:contain }
.material svg:last-child { margin-left:auto }
@container(max-width:680px) {
  li { grid-template-columns:20px 1fr; gap:10px }
  li>div:last-child { grid-column:2 }
}
</style>
