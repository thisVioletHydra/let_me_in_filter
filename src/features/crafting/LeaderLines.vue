<template>
  <svg class="leaders" aria-hidden="true"><path :d="path" /><circle v-for="dot in dots" :key="dot.join()" :cx="dot[0]" :cy="dot[1]" r="2" /></svg>
</template>

<script setup lang="ts">
// Leader lines of the drawing: from the item's picture to every property and socket of the card.
// They run behind the words, along the margin and under the last line, so nothing is crossed out.
import { getCurrentInstance, onBeforeUnmount, onMounted, ref } from 'vue';

const path = ref('');
const dots = ref<[number, number][]>([]);
const radius = 75;
const margin = 6;
const self = getCurrentInstance()!;

// Offsets and not rects: a line still sliding in is measured where it will stand.
function place(element: HTMLElement, card: HTMLElement): { x: number, y: number } {
  let x = 0;
  let y = 0;
  for (let at: HTMLElement | null = element; at && at !== card; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }

  return { x, y };
}

function draw(): void {
  const card = (self.proxy!.$el as SVGElement).parentElement;
  const halo = card?.querySelector<HTMLElement>('.halo');
  if (!card || !halo)
    return clear();
  // The halo is centred on its own point by a transform, which offsets leave out.
  const { x: cx, y: cy } = place(halo, card);
  const parts: string[] = [];
  const ends: [number, number][] = [];
  const rows = [...card.querySelectorAll<HTMLElement>('li:not(.line-leave-active)')].map(row => Math.round(place(row, card).y + row.offsetHeight / 2));
  if (rows.length) {
    // Level under the last line, however tall it is, so the leader never climbs back over the words.
    const under = Math.max(...[...card.querySelectorAll<HTMLElement>('li:not(.line-leave-active)')].map(row => place(row, card).y + row.offsetHeight));
    const foot = Math.round(Math.max(under + 8, cy + radius * .7));
    parts.push(`M${margin} ${rows[0]}V${foot}H${Math.round(cx - radius * .7)}`);
    for (const y of rows) {
      parts.push(`M${margin} ${y}h7`);
      ends.push([margin + 7, y]);
    }
  }
  for (const socket of card.querySelectorAll<HTMLElement>('.row button')) {
    const at = place(socket, card);
    const x = Math.round(at.x + socket.offsetWidth / 2);
    parts.push(`M${Math.round(cx)} ${Math.round(cy + radius)}V${Math.round(at.y - 9)}H${x}V${Math.round(at.y)}`);
    ends.push([x, Math.round(at.y)]);
  }
  const next = parts.join('');
  if (next !== path.value) {
    path.value = next;
    dots.value = ends;
  }
}
function clear(): void {
  path.value = '';
  dots.value = [];
}

let resized: ResizeObserver | undefined;
let changed: MutationObserver | undefined;
onMounted(() => {
  const card = (self.proxy!.$el as SVGElement).parentElement!;
  resized = new ResizeObserver(draw);
  resized.observe(card);
  changed = new MutationObserver(draw);
  changed.observe(card, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] });
  draw();
});
onBeforeUnmount(() => {
  resized?.disconnect();
  changed?.disconnect();
});
</script>

<style scoped>
.leaders { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; overflow: hidden; pointer-events: none; }
path { fill: none; stroke: var(--ink); stroke-width: 1; shape-rendering: crispEdges; }
circle { fill: var(--ink); }
/* A phone has no margin to spare. */
@media (max-width: 700px) {
  .leaders { display: none; }
}
</style>
