<template>
  <div class="node">
    <button class="card" :class="node.tone" aria-haspopup="dialog" @click="emit('open', node, total)">
      <strong>{{ title }}</strong>
      <span class="art">
        <template v-if="node.use.length">
          <img v-for="name in node.use" :key="name" :src="spriteFor(name)" alt="" draggable="false">
        </template>
        <img v-else-if="node.art" class="base" :src="base + node.art" alt="" draggable="false">
        <component :is="node.tone === 'trash' ? Trash2 : Trophy" v-else :size="40" />
      </span>
      <span class="result">{{ node.result }}</span>
      <span v-if="node.find" class="find">
        <Search :size="14" />
        <span>Ищем <b v-for="mod in node.find" :key="mod.EN">{{ mod[language] }}</b></span>
      </span>
      <span v-if="node.use.length" class="price">
        <template v-if="cost !== undefined">{{ money(cost) }}</template>
        <template v-else>цены нет</template>
      </span>
    </button>
    <ul v-if="node.branches">
      <li v-for="branch in node.branches" :key="branch.node.id">
        <span class="when" :class="branch.node.tone">{{ branch.when }}<ArrowRight :size="14" /></span>
        <CraftNode :node="branch.node" :language="language" :sprite-for="spriteFor" :cost-of="costOf" :money="money" :spent="total"
          @open="(next, sum) => emit('open', next, sum)" />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { CraftNode } from '../../data/craft-trees.ts';
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { ArrowRight, Search, Trash2, Trophy } from 'lucide-vue-next';
import { computed } from 'vue';
import { local } from './material-name.ts';

const { node, language, costOf, spent = 0 } = defineProps<{
  node: CraftNode
  language: ClientLanguage
  spriteFor: (name: string) => string | undefined
  costOf: (names: string[]) => number | undefined
  money: (divines: number) => string
  spent?: number
}>();
const emit = defineEmits<{ open: [node: CraftNode, total: number | undefined] }>();
const base = import.meta.env.BASE_URL;
const cost = computed(() => costOf(node.use));
// Неизвестная цена делает неизвестной и сумму по всей ветке ниже.
const total = computed(() => cost.value === undefined ? Number.NaN : spent + cost.value);
const title = computed(() => node.title ?? node.use.map(name => local(name, language)).join(' + '));
</script>

<style scoped>
.node { display:flex; align-items:flex-start }
.card { display:flex; flex:none; flex-direction:column; align-items:stretch; gap:8px; width:176px; padding:12px; font:inherit; font-size:13px; text-align:center; color:#dce6f7; background:#1a2537; border:1px solid #3b5274; border-radius:14px; cursor:pointer }
.card:hover,.card:focus-visible { border-color:#8fc4ff; background:#202e45 }
.card.good { border-color:#3f8f76; background:#152a2c }
.card.trash { border:2px dashed #94565d; background:#271d27 }
strong { font-size:14px; line-height:1.35; color:#ffdaa1 }
.art { display:flex; justify-content:center; align-items:center; gap:8px; min-height:56px }
.art img { width:52px; height:52px; object-fit:contain }
.art img.base { width:90px; height:110px }
.good .art { color:#85e5c1 }
.trash .art { color:#ff9ea6 }
.result { color:#b8c8df; line-height:1.4 }
.find { display:flex; gap:6px; align-items:flex-start; padding:7px 8px; text-align:left; border-radius:9px; background:#10313a; color:#9fd9e8 }
.find svg { flex:none; margin-top:2px }
.find b { display:block; color:#85e5c1 }
.price { font-weight:700; color:#ffd398 }
ul { list-style:none; margin:0; padding:0 0 0 14px; position:relative }
ul::before { content:''; position:absolute; left:0; top:40px; width:14px; border-top:2px solid #4b6b94 }
li { display:flex; align-items:flex-start; position:relative; padding:0 0 18px 14px }
li:last-child { padding-bottom:0 }
li::before { content:''; position:absolute; left:0; top:0; bottom:0; border-left:2px solid #4b6b94 }
li::after { content:''; position:absolute; left:0; top:40px; width:14px; border-top:2px solid #4b6b94 }
li:first-child::before { top:40px }
li:last-child::before { bottom:auto; height:40px }
li:first-child:last-child::before { display:none }
.when { display:flex; flex:none; flex-direction:column; align-items:center; width:80px; margin:14px 4px 0 0; text-align:center; font-size:12px; font-weight:700; line-height:1.3; color:#a9c8ee }
.when.good { color:#85e5c1 }
.when.trash { color:#ff9ea6 }
.when svg { width:100%; margin-top:4px }
@container (max-width:700px) {
  .node { flex-direction:column; align-items:stretch }
  .card { width:auto }
  ul { padding:0 0 0 14px; margin-left:8px; border-left:2px solid #4b6b94 }
  ul::before,li::before,li::after { display:none }
  li,li:last-child { flex-direction:column; align-items:stretch; padding:10px 0 0 }
  .when { flex-direction:row; justify-content:flex-start; gap:6px; width:auto; margin:0 0 6px }
  .when svg { width:14px; margin:0; transform:rotate(90deg) }
}
</style>
