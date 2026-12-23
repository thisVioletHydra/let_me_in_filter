<template>
  <div class="node">
    <button class="card" :class="node.tone" :data-node="node.id" :data-parent="parent" :data-tone="node.tone" aria-haspopup="dialog" @click="emit('open', node, total)">
      <span class="head">
        <IsoIcon :kind="icon" />
        <span><strong>{{ title }}</strong><small>{{ kind }}</small></span>
      </span>
      <span v-if="node.art" class="row art"><img :src="base + node.art" alt="" draggable="false"></span>
      <span v-if="node.use.length" class="row items">
        <span><img v-for="name in node.use" :key="name" :src="spriteFor(name)" alt="" draggable="false"></span>
        <b>{{ cost === undefined ? 'цены нет' : money(cost) }}</b>
      </span>
      <span class="row">{{ node.result }}</span>
      <span v-if="node.find" class="row find">
        <span>Ищем</span>
        <b v-for="mod in node.find" :key="mod.EN">{{ mod[language] }}</b>
      </span>
    </button>
    <ul v-if="node.branches">
      <li v-for="branch in node.branches" :key="branch.node.id">
        <span class="when" :class="branch.node.tone">{{ branch.when }}</span>
        <CraftNode :node="branch.node" :parent="node.id" :language="language" :sprite-for="spriteFor" :cost-of="costOf" :money="money" :spent="total"
          @open="(next, sum) => emit('open', next, sum)" />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { CraftNode } from '../../data/craft-trees.ts';
import type { ClientLanguage } from '../../studio/crafting/trade.ts';
import type { IsoKind } from './IsoIcon.vue';

import { computed } from 'vue';
import { local } from './material-name.ts';

import IsoIcon from './IsoIcon.vue';

const { node, language, costOf, spent = 0 } = defineProps<{
  node: CraftNode
  language: ClientLanguage
  spriteFor: (name: string) => string | undefined
  costOf: (names: string[]) => number | undefined
  money: (divines: number) => string
  parent?: string
  spent?: number
}>();
const emit = defineEmits<{ open: [node: CraftNode, total: number | undefined] }>();
const base = import.meta.env.BASE_URL;
const cost = computed(() => costOf(node.use));
// Неизвестная цена делает неизвестной и сумму по всей ветке ниже.
const total = computed(() => cost.value === undefined ? Number.NaN : spent + cost.value);
const title = computed(() => node.title ?? node.use.map(name => local(name, language)).join(' + '));
const icon = computed<IsoKind>(() => {
  if (node.tone !== undefined) return node.tone === 'good' ? 'win' : 'trash';

  if (node.use.length === 0) return 'base';

  if (node.use.includes('Regal Orb')) return 'random';

  return node.use.length > 1 ? 'two' : 'one';
});
const kind = computed(() => {
  if (node.tone !== undefined) return 'Итог';

  return node.use.length ? 'Кидаем' : 'Основа';
});
</script>

<style scoped>
.node { display:flex; align-items:flex-start }
.card { display:flex; flex:none; flex-direction:column; align-items:stretch; gap:4px; width:212px; padding:8px; font:inherit; font-size:12px; line-height:1.4; text-align:left; color:#39404d; background:#fff; border:1px solid #e4e7ec; border-radius:14px; box-shadow:0 2px 10px #1018280f; cursor:pointer }
.card:hover,.card:focus-visible { background:#fff; border-color:#8b93a3; box-shadow:0 6px 18px #1018281f }
.card.good { border-color:#a9dca1 }
.card.trash { border-color:#f4b6b4 }
.head { display:flex; gap:8px; align-items:center; min-height:44px }
.head > span { min-width:0 }
strong { display:block; font-size:13px; line-height:1.3; color:#171a20 }
small { display:block; font-size:11px; color:#8a93a3 }
.row { display:block; padding:6px 8px; background:#f4f5f7; border-radius:8px }
.art { display:flex; justify-content:center }
.art img { width:66px; height:80px; object-fit:contain; filter:drop-shadow(0 2px 3px #0005) }
.items { display:flex; justify-content:space-between; align-items:center; gap:8px }
.items span { display:flex; gap:4px }
.items img { width:30px; height:30px; object-fit:contain; filter:drop-shadow(0 1px 2px #0006) }
.items b { color:#171a20; white-space:nowrap }
.find { background:#eef8ec }
.find span { display:block; color:#6c7a69 }
.find b { display:block; color:#1f6b16 }
ul { list-style:none; margin:0; padding:0 0 0 52px }
li { display:flex; flex-direction:column; align-items:flex-start; padding-bottom:14px }
li:last-child { padding-bottom:0 }
.when { margin:0 0 5px; padding:2px 9px; font-size:11px; font-weight:700; color:#39404d; background:#fff; border-radius:8px; box-shadow:0 1px 4px #10182814 }
.when.good { color:#27791c }
.when.trash { color:#c6302d }
@container (max-width:700px) {
  .node { flex-direction:column; align-items:stretch }
  .card { width:auto }
  ul { margin:0 0 0 10px; padding:0 0 0 14px; border-left:2px solid #171a20 }
  li,li:last-child { align-items:stretch; padding:12px 0 0 }
  .when { align-self:flex-start }
}
</style>
