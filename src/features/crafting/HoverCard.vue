<template>
  <span ref="anchor" class="anchor" @pointerenter="over($event)" @pointerleave="out($event)" @click="show">
    <slot />
  </span>
  <div ref="card" class="hover-card" popover="manual" role="tooltip">
    <slot name="card" />
  </div>
</template>

<script setup lang="ts">
// A small window by what the mouse is over; a tap opens it on a phone, a tap elsewhere closes it.
// It lives in the top layer, so the card of the item does not cut it.
import { onBeforeUnmount, useTemplateRef } from 'vue';

const anchor = useTemplateRef<HTMLElement>('anchor');
const card = useTemplateRef<HTMLElement>('card');

function show(): void {
  const element = card.value;
  const box = anchor.value?.getBoundingClientRect();
  if (element === null || box === undefined)
    return;

  element.showPopover();
  const gap = 8;
  const { offsetWidth: width, offsetHeight: height } = element;
  element.style.top = `${Math.max(gap, Math.min(box.top - 8, window.innerHeight - gap - height))}px`;
  const right = box.right + gap;
  element.style.left = `${right + width > document.documentElement.clientWidth - gap ? Math.max(gap, box.left - gap - width) : right}px`;
  window.addEventListener('pointerdown', away, { capture: true });
  window.addEventListener('scroll', hide, { capture: true, passive: true, once: true });
}

function hide(): void {
  card.value?.hidePopover();
  window.removeEventListener('pointerdown', away, { capture: true });
}
function away(event: PointerEvent): void {
  if (event.target instanceof Node && anchor.value?.contains(event.target) !== true)
    hide();
}
const over = (event: PointerEvent) => event.pointerType === 'mouse' && show();
const out = (event: PointerEvent) => event.pointerType === 'mouse' && hide();

onBeforeUnmount(hide);
</script>

<style scoped>
.anchor { display: inline-flex; }
.hover-card { position: fixed; inset: auto; margin: 0; max-width: calc(100vw - 16px); padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); color: var(--text); font-size: 13px; line-height: 1.4; text-align: left; text-shadow: none; box-shadow: 0 10px 28px #0008; pointer-events: none; }
</style>
