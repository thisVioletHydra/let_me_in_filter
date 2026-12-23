<template>
  <section class="craft-tree">
    <header>
      <div><small>LOOT STUDIO　/　КРАФТ</small><h1>Крафт-дерево</h1></div>
      <div class="tools">
        <button v-for="lang in languages" :key="lang" :aria-pressed="language === lang" @click="language = lang">{{ lang }}</button>
        <button @click="emit('back')">← Все предметы</button>
      </div>
    </header>
    <article v-for="tree in craftTrees" :key="tree.title">
      <h2>{{ tree.title }}</h2>
      <p>{{ tree.note }} Нажми на карточку, чтобы прочитать подробнее.</p>
      <div class="board">
        <CraftNode :node="tree.root" :language="language" :sprite-for="spriteFor" :cost-of="costOf" :money="money" @open="open" />
      </div>
      <p class="foot">
        <template v-if="market">Цены материалов из нашей базы · {{ market.league }} · {{ date }}. </template>
        <template v-else>Цены ещё не загружены. </template>
        Шансы выпадения свойств не посчитаны. <a :href="tree.source" target="_blank" rel="noopener">Свойства на PoE2DB</a>
      </p>
    </article>
    <dialog ref="dialog" @click.self="dialog?.close()">
      <div v-if="shown" class="sheet">
        <button class="close" aria-label="Закрыть" @click="dialog?.close()"><X :size="18" /></button>
        <h3>{{ shown.title ?? shown.use.map(name => local(name, language)).join(' + ') }}</h3>
        <p>{{ shown.result }}</p>
        <ol><li v-for="line in shown.details" :key="line">{{ line }}</li></ol>
        <template v-if="shown.find">
          <h4>Что ищем</h4>
          <button v-for="mod in shown.find" :key="mod.EN" class="copy" @click="copy(mod[language])"><Copy :size="14" />{{ mod[language] }}</button>
        </template>
        <template v-if="shown.use.length">
          <h4>Что кидаем и сколько стоит</h4>
          <button v-for="name in shown.use" :key="name" class="copy" @click="copy(local(name, language))">
            <img :src="spriteFor(name)" alt="" draggable="false">{{ local(name, language) }}
            <b>{{ quote(name) === undefined ? 'цены нет' : money(quote(name)!) }}</b>
          </button>
          <p v-if="shownTotal !== undefined && Number.isFinite(shownTotal)">Всего потрачено к этому шагу, без основы: <b>{{ money(shownTotal) }}</b></p>
        </template>
        <output role="status">{{ copied }}</output>
      </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';
import type { CraftNode as Node } from '../../data/craft-trees.ts';
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { Copy, X } from 'lucide-vue-next';
import { computed, ref, useTemplateRef } from 'vue';
import { craftTrees } from '../../data/craft-trees.ts';
import { local } from './material-name.ts';

import CraftNode from './CraftNode.vue';

const { market } = defineProps<{ market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const languages = ['EN', 'RU'] as const;
const language = ref<ClientLanguage>('RU');
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const shown = ref<Node>();
const shownTotal = ref<number>();
const copied = ref('');
const quotes = computed(() => new Map(market?.quotes.map(row => [row.name, row.divines])));
const date = computed(() => market ? new Date(market.fetchedAt).toLocaleDateString('ru') : '');

function quote(name: string): number | undefined {
  return quotes.value.get(name);
}

function costOf(names: string[]): number | undefined {
  let sum = 0;
  for (const name of names) {
    const value = quote(name);
    if (value === undefined) return undefined;
    sum += value;
  }

  return sum;
}

function money(divines: number): string {
  const exalted = quote('Exalted Orb');
  if (divines >= 0.5 || !exalted)
    return `≈ ${divines.toLocaleString('ru', { maximumFractionDigits: 3 })} Div`;

  return `≈ ${(divines / exalted).toLocaleString('ru', { maximumFractionDigits: 0 })} Ex`;
}

function open(node: Node, total: number | undefined): void {
  shown.value = node;
  shownTotal.value = total;
  copied.value = '';
  dialog.value?.showModal();
}

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    copied.value = 'Скопировано · ' + text;
  } catch {
    copied.value = 'Не удалось скопировать';
  }
}
</script>

<style scoped>
.craft-tree { grid-area:2 / 2; min-width:0; min-height:0; overflow:auto; padding:20px 24px; container-type:inline-size }
header { display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px; align-items:end }
h1 { margin:4px 0 0 }
h2 { margin:22px 0 4px }
p { color:#b8c8df }
small { color:#9bb0cb; letter-spacing:.1em }
a { color:#8fc4ff }
.tools { display:flex; gap:8px }
button { font:inherit; color:inherit; background:#1d2b40; border:1px solid #3b5274; border-radius:10px; padding:7px 12px; cursor:pointer }
button[aria-pressed=true] { background:#2b4a70; border-color:#8fc4ff }
.board { overflow-x:auto; padding:14px 0 }
.board > * { width:max-content }
.foot { font-size:13px }
dialog { width:min(520px, calc(100vw - 24px)); padding:0; color:#dce6f7; background:#172235; border:1px solid #4b6b94; border-radius:16px }
dialog::backdrop { background:#050a14b0 }
.sheet { position:relative; padding:20px 22px }
.sheet h3 { margin:0 40px 8px 0; color:#ffdaa1 }
.sheet h4 { margin:16px 0 8px }
.sheet li { margin-bottom:6px; line-height:1.45 }
.sheet ol { padding-left:20px }
.close { position:absolute; top:12px; right:12px; padding:6px }
.copy { display:flex; width:100%; gap:8px; align-items:center; margin-bottom:8px; text-align:left }
.copy img { width:30px; height:30px; object-fit:contain }
.copy b { margin-left:auto; color:#ffd398; white-space:nowrap }
output { display:block; min-height:1.2em; color:#85e5c1; font-size:13px }
@container (max-width:700px) {
  .board > * { width:auto }
}
@media (max-width:800px) {
  .craft-tree { grid-area:2 / 1; padding:14px 12px }
}
</style>
