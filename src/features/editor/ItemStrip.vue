<template>
  <div v-if="names.length" class="item-strip" :aria-label="`Предметы правила: ${names.length}`" role="group">
    <button v-if="canBack" type="button" class="strip-arrow back" aria-label="Прокрутить назад" @click="page(-1)">
      <ChevronLeft :size="16" />
    </button>
    <div ref="track" class="strip-track" :class="{ dragging }" @scroll.passive="measure" @wheel="wheel" @pointerdown="grab" @pointermove="drag" @pointerup="release" @pointercancel="release" @click.capture="swallowClick">
      <button
        v-for="name in names"
        :key="name"
        type="button"
        class="strip-item"
        :class="{ active: name === current, bare: !spriteFor(name) }"
        :aria-pressed="name === current"
        :data-peek="name"
        @click="emit('choose', name)"
      >
        <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false" loading="lazy" decoding="async" width="30" height="30">
        <span>{{ name }}</span>
      </button>
    </div>
    <button v-if="canForward" type="button" class="strip-arrow forward" aria-label="Прокрутить вперёд" @click="page(1)">
      <ChevronRight :size="16" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';

const props = defineProps<{ names: string[], current: string, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ choose: [name: string] }>();

const track = useTemplateRef<HTMLDivElement>('track');
const canBack = ref(false);
const canForward = ref(false);

function measure(): void {
  const element = track.value;
  if (element === null)
    return;

  // A few pixels of slack: snapping and focus rings can leave the track a hair off its edge.
  canBack.value = element.scrollLeft > 4;
  canForward.value = element.scrollLeft + element.clientWidth < element.scrollWidth - 4;
}

function page(direction: 1 | -1): void {
  const element = track.value;
  element?.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: 'smooth' });
}

// Shift + wheel scrolls sideways; a plain vertical wheel keeps scrolling the page.
function wheel(event: WheelEvent): void {
  const element = track.value;
  if (element === null || !event.shiftKey || event.deltaX !== 0)
    return;

  event.preventDefault();
  element.scrollBy({ left: event.deltaY });
}

// Mouse drag scrolls the strip; touch keeps the native pan. A drag past the threshold is not a click.
const dragThreshold = 5;
const dragging = ref(false);
let pointer: { id: number, x: number, left: number } | undefined;
let moved = false;

function grab(event: PointerEvent): void {
  if (event.pointerType !== 'mouse' || event.button !== 0 || track.value === null)
    return;

  pointer = { id: event.pointerId, x: event.clientX, left: track.value.scrollLeft };
  moved = false;
}

function drag(event: PointerEvent): void {
  const element = track.value;
  if (pointer === undefined || element === null || event.pointerId !== pointer.id)
    return;

  const distance = event.clientX - pointer.x;
  if (moved === false && Math.abs(distance) < dragThreshold)
    return;

  if (moved === false) {
    moved = true;
    dragging.value = true;
    element.setPointerCapture(event.pointerId);
  }

  element.scrollLeft = pointer.left - distance;
}

function release(event: PointerEvent): void {
  if (pointer?.id !== event.pointerId)
    return;

  pointer = undefined;
  dragging.value = false;
  if (track.value?.hasPointerCapture(event.pointerId))
    track.value.releasePointerCapture(event.pointerId);
}

function swallowClick(event: MouseEvent): void {
  if (moved === false)
    return;

  moved = false;
  event.preventDefault();
  event.stopPropagation();
}

const observer = new ResizeObserver(measure);
onMounted(() => {
  if (track.value)
    observer.observe(track.value);
});
onBeforeUnmount(() => observer.disconnect());

watch(() => [props.names, props.current] as const, async () => {
  await nextTick();
  const element = track.value;
  const active = element?.querySelector<HTMLElement>('.active');
  if (element && active) {
    // Scroll only this horizontal strip, never the preview pane itself.
    const area = element.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.left < area.left)
      element.scrollLeft += item.left - area.left;
    else if (item.right > area.right)
      element.scrollLeft += item.right - area.right;
  }

  measure();
}, { immediate: true });
</script>

<style scoped>
.item-strip { position: relative; min-inline-size: 0; margin-block: 8px 12px; }
.strip-track { display: flex; gap: 6px; padding: 2px; scroll-padding-inline: 2px; overflow-x: auto; touch-action: pan-x pan-y; cursor: grab; scroll-snap-type: x proximity; scrollbar-width: none; overscroll-behavior-x: contain; }
.strip-track::-webkit-scrollbar { display: none; }
.strip-track.dragging { cursor: grabbing; scroll-snap-type: none; }
.strip-track.dragging .strip-item { pointer-events: none; }
.strip-item { flex: 0 0 76px; cursor: pointer; display: grid; justify-items: center; align-content: center; gap: 4px; min-inline-size: 0; block-size: 64px; padding: 6px 5px; border: 1px solid var(--line); border-radius: 10px; background: var(--well); color: var(--muted); font-size: 10px; scroll-snap-align: start; -webkit-user-select: none; user-select: none; }
/* The track clips overflow, so focus is drawn inside the tile. */
.strip-item:focus-visible { outline-offset: -2px; }
.strip-item:hover { border-color: var(--line-hover); color: var(--text); }
.strip-item.active { border-color: var(--accent); background: var(--accent-wash); color: white; }
.strip-item img { inline-size: 30px; block-size: 30px; object-fit: contain; filter: drop-shadow(0 2px 2px #08090db0); }
.strip-item.bare { block-size: 34px; }
.strip-track:has(img) .strip-item.bare { block-size: 64px; }
.strip-item span { inline-size: 100%; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.strip-arrow { position: absolute; inset-block: 0; z-index: 1; display: grid; place-items: center; inline-size: 30px; padding: 0; border: 0; color: white; }
.strip-arrow.back { inset-inline-start: 0; background: linear-gradient(to right, var(--panel) 55%, transparent); justify-items: start; }
.strip-arrow.forward { inset-inline-end: 0; background: linear-gradient(to left, var(--panel) 55%, transparent); justify-items: end; }
.strip-arrow:hover { color: var(--accent); }
</style>
