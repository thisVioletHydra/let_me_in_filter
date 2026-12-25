<template>
  <div class="craft-tree">
    <div ref="frame" class="board">
      <div ref="canvas" class="canvas" :style="{ zoom: scale }">
        <svg aria-hidden="true">
          <g v-for="link in links" :key="link.id" :class="link.tone">
            <path :d="link.path" />
            <circle :cx="link.from[0]" :cy="link.from[1]" r="4" />
            <circle :cx="link.to[0]" :cy="link.to[1]" r="4" />
          </g>
        </svg>
        <CraftNode :node="root" :language="language" :sprite-for="spriteFor" :cost-of="costOf" :money="money" @open="open" />
      </div>
    </div>
    <p class="foot">
      <span>Нажми на карточку, чтобы прочитать подробнее.</span>
      <span v-if="overflowing">Листай дерево вправо.</span>
      <span v-if="market">Цены материалов · {{ market.league }} · {{ date }}.</span>
    </p>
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
          <button v-for="name in shown.use" :key="name" :data-peek="name" class="copy" @click="copy(local(name, language))">
            <img :src="spriteFor(name)" alt="" draggable="false">{{ local(name, language) }}
            <b>{{ quote(name) === undefined ? 'цены нет' : money(quote(name)!) }}</b>
          </button>
          <p v-if="shownTotal !== undefined && Number.isFinite(shownTotal)">Всего потрачено к этому шагу, без основы: <b>{{ money(shownTotal) }}</b></p>
        </template>
        <output role="status">{{ copied }}</output>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';
import type { CraftNode as Node } from '../../data/craft-trees.ts';
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { Copy, X } from 'lucide-vue-next';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { local } from './material-name.ts';

import CraftNode from './CraftNode.vue';

const { market, root, language } = defineProps<{
  root: Node
  language: ClientLanguage
  market: Market | undefined
  spriteFor: (name: string) => string | undefined
}>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const shown = ref<Node>();
const shownTotal = ref<number>();
const copied = ref('');
const quotes = computed(() => new Map(market?.quotes.map(row => [row.name, row.divines])));
const date = computed(() => market ? new Date(market.fetchedAt).toLocaleDateString('ru') : '');

type Link = { id: string, path: string, tone: string, from: number[], to: number[] };

const canvas = useTemplateRef<HTMLElement>('canvas');
const links = ref<Link[]>([]);
const frame = useTemplateRef<HTMLElement>('frame');
// Длинное дерево уменьшается, чтобы влезть по ширине. Мельче этого текст не читается.
const smallest = 0.7;
const scale = ref(1);
const overflowing = ref(false);

function fit(): void {
  const board = frame.value;
  const content = canvas.value?.querySelector<HTMLElement>(':scope > .node');
  if (board === null || content === null || content === undefined) return;

  const style = getComputedStyle(board);
  const room = board.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  // Узкая доска раскладывает дерево сверху вниз, там уменьшать нечего.
  const narrow = frame.value?.parentElement !== null && (frame.value?.parentElement?.clientWidth ?? 0) <= 700;
  const width = content.offsetWidth;
  scale.value = narrow || width === 0 ? 1 : Math.max(smallest, Math.min(1, room / width));
  overflowing.value = narrow === false && width * scale.value > room + 1;
}
// Общий ствол веток остаётся чёрным: цветные линии рисуются под обычными.
const order = ['trash', 'good', ''];

// Линия выходит из правого края карточки и плавно приходит в левый край следующей.
function connect(from: number[], to: number[]): string {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const middle = x1 + 20;
  const radius = Math.min(14, Math.abs(y2 - y1) / 2);
  const turn = Math.sign(y2 - y1) * radius;

  return `M${x1} ${y1}H${middle - radius}Q${middle} ${y1} ${middle} ${y1 + turn}V${y2 - turn}Q${middle} ${y2} ${middle + radius} ${y2}H${x2}`;
}

async function draw(): Promise<void> {
  fit();
  await nextTick();
  // id карточек уникальны только внутри своего холста.
  const board = canvas.value;
  if (board === null) return;

  links.value = [board].flatMap(() => {
    const origin = board.getBoundingClientRect();
    const cards = [...board.querySelectorAll<HTMLElement>('[data-node]')];

    return cards.flatMap((card) => {
      const parent = cards.find(other => other.dataset.node === card.dataset.parent);
      if (parent === undefined) return [];

      const start = parent.getBoundingClientRect();
      const end = card.getBoundingClientRect();
      const from = [(start.right - origin.left) / scale.value, (start.top - origin.top) / scale.value + 30];
      const to = [(end.left - origin.left) / scale.value, (end.top - origin.top) / scale.value + 30];


      return [{ id: card.dataset.node!, path: connect(from, to), tone: card.dataset.tone ?? '', from, to }];
    });
  }).sort((a, b) => order.indexOf(a.tone) - order.indexOf(b.tone));
}

const observer = new ResizeObserver(() => void draw());
onMounted(() => {
  if (canvas.value !== null) observer.observe(canvas.value);

  if (frame.value !== null) observer.observe(frame.value);
});
// Другой рецепт той же высоты не меняет размер холста, поэтому линии перерисовываем сами.
watch([() => root, () => language], () => void nextTick(draw));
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

  return `≈ ${(divines / exalted).toLocaleString('ru', { maximumFractionDigits: divines < exalted ? 1 : 0 })} Ex`;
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
.craft-tree { min-width:0; margin:18px 0; container-type:inline-size }
.board { overflow-x:auto; padding:18px 16px; background:#0f1725 radial-gradient(#2c3a52 1px, transparent 1.5px) 0 0 / 16px 16px; border:1px solid #2a3950; border-radius:16px }
.canvas { position:relative; width:max-content }
.canvas > svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none }
.canvas > .node { position:relative; pointer-events:none }
.canvas :deep(.card) { pointer-events:auto }
g { fill:#0f1725; stroke:#7f93b3; stroke-width:2 }
g path { fill:none }
g.good { stroke:#4cbb3c }
g.trash { stroke:#ef5350 }
.foot { display:flex; flex-wrap:wrap; gap:0 10px; margin:8px 0 0; font-size:13px; color:#9fb0ca }
dialog { width:min(520px, calc(100vw - 24px)); padding:0; color:#c6d2e6; background:#172235; border:1px solid #374760; border-radius:18px; box-shadow:0 20px 60px #0008 }
dialog::backdrop { background:#050a14b0 }
.sheet { position:relative; padding:20px 22px }
.sheet h3 { margin:0 40px 8px 0; color:#ffdaa1; font-size:16px }
.sheet h4 { margin:16px 0 8px; color:#9fb0ca; font-size:12px; text-transform:uppercase }
.sheet li { margin-bottom:6px; line-height:1.45 }
.sheet ol { padding-left:20px }
.close { position:absolute; top:12px; right:12px; padding:6px }
.sheet button { font:inherit; color:#eff4ff; background:#1b293d; border:1px solid #374760; border-radius:10px; cursor:pointer }
.copy { display:flex; width:100%; gap:8px; align-items:center; margin-bottom:8px; padding:7px 12px; text-align:left }
.copy img { width:30px; height:30px; object-fit:contain }
.copy b { margin-left:auto; color:#ffd398; white-space:nowrap }
output { display:block; min-height:1.2em; color:#85e5c1; font-size:13px }
@container (max-width:700px) {
  .board { padding:12px 10px }
  .canvas { width:auto }
  .canvas > svg { display:none }
}
</style>
