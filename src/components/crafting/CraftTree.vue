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
        <div ref="canvas" class="canvas">
          <svg aria-hidden="true">
            <g v-for="link in links" :key="link.id" :class="link.tone">
              <path :d="link.path" />
              <circle :cx="link.from[0]" :cy="link.from[1]" r="4" />
              <circle :cx="link.to[0]" :cy="link.to[1]" r="4" />
            </g>
          </svg>
          <CraftNode :node="tree.root" :language="language" :sprite-for="spriteFor" :cost-of="costOf" :money="money" @open="open" />
        </div>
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
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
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

type Link = { id: string, path: string, tone: string, from: number[], to: number[] };

const canvas = useTemplateRef<HTMLElement[]>('canvas');
const links = ref<Link[]>([]);
// Общий ствол веток остаётся чёрным: цветные линии рисуются под обычными.
const order = ['trash', 'good', ''];

// Линия выходит из правого края карточки и плавно приходит в левый край следующей.
function connect(from: number[], to: number[]): string {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const middle = x1 + 24;
  const radius = Math.min(14, Math.abs(y2 - y1) / 2);
  const turn = Math.sign(y2 - y1) * radius;

  return `M${x1} ${y1}H${middle - radius}Q${middle} ${y1} ${middle} ${y1 + turn}V${y2 - turn}Q${middle} ${y2} ${middle + radius} ${y2}H${x2}`;
}

function draw(): void {
  // id карточек уникальны только внутри своего холста.
  links.value = (canvas.value ?? []).flatMap((board) => {
    const origin = board.getBoundingClientRect();
    const cards = [...board.querySelectorAll<HTMLElement>('[data-node]')];

    return cards.flatMap((card) => {
      const parent = cards.find(other => other.dataset.node === card.dataset.parent);
      if (parent === undefined) return [];

      const start = parent.getBoundingClientRect();
      const end = card.getBoundingClientRect();
      const from = [start.right - origin.left, start.top - origin.top + 30];
      const to = [end.left - origin.left, end.top - origin.top + 30];


      return [{ id: card.dataset.node!, path: connect(from, to), tone: card.dataset.tone ?? '', from, to }];
    });
  }).sort((a, b) => order.indexOf(a.tone) - order.indexOf(b.tone));
}

const observer = new ResizeObserver(draw);
onMounted(() => canvas.value?.forEach(board => observer.observe(board)));
onBeforeUnmount(() => observer.disconnect());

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
.board { overflow-x:auto; padding:20px 18px; background:#f1f2f4 radial-gradient(#cfd3da 1px, transparent 1.5px) 0 0 / 16px 16px; border-radius:16px }
.canvas { position:relative; width:max-content }
.canvas > svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none }
.canvas > .node { position:relative; pointer-events:none }
.canvas :deep(.card) { pointer-events:auto }
g { fill:#fff; stroke:#171a20; stroke-width:2 }
g path { fill:none }
g.good { stroke:#4cbb3c }
g.trash { stroke:#ef5350 }
.foot { font-size:13px }
dialog { width:min(520px, calc(100vw - 24px)); padding:0; color:#39404d; background:#fff; border:0; border-radius:18px; box-shadow:0 20px 60px #0006 }
dialog::backdrop { background:#050a14b0 }
.sheet { position:relative; padding:20px 22px }
.sheet h3 { margin:0 40px 8px 0; color:#171a20; font-size:16px }
.sheet h4 { margin:16px 0 8px; color:#8a93a3; font-size:12px; text-transform:uppercase }
.sheet p { color:#39404d }
.sheet button { color:#171a20; background:#f4f5f7; border-color:#e4e7ec }
.sheet li { margin-bottom:6px; line-height:1.45 }
.sheet ol { padding-left:20px }
.close { position:absolute; top:12px; right:12px; padding:6px }
.copy { display:flex; width:100%; gap:8px; align-items:center; margin-bottom:8px; text-align:left }
.copy img { width:30px; height:30px; object-fit:contain }
.copy b { margin-left:auto; color:#171a20; white-space:nowrap }
output { display:block; min-height:1.2em; color:#1f6b16; font-size:13px }

@container (max-width:700px) {
  .board { padding:12px 10px }
  .canvas { width:auto }
  .canvas > svg { display:none }
}
@media (max-width:800px) {
  .craft-tree { grid-area:2 / 1; padding:14px 12px }
}
</style>
