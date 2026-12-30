<template>
  <span ref="word" class="mod-term" lang="en" tabindex="0" :aria-describedby="id" @pointerenter="show" @pointerleave="hide" @focus="show" @blur="hide">{{ en }}</span>
  <span :id="id" ref="card" class="mod-peek" role="tooltip" lang="ru" popover="manual">{{ ru }}</span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, useId, useTemplateRef } from 'vue';

// A game stat written exactly as the English client shows it; hover, focus or tap gives the translation.
defineProps<{ en: string, ru: string }>();
const id = useId();
const word = useTemplateRef<HTMLElement>('word');
const card = useTemplateRef<HTMLElement>('card');

function show(): void {
  const element = card.value;
  const box = word.value?.getBoundingClientRect();
  if (element === null || box === undefined)
    return;

  element.showPopover();
  const gap = 8;
  const { offsetWidth: width, offsetHeight: height } = element;
  const below = box.bottom + gap;
  element.style.top = `${below + height > window.innerHeight - gap ? box.top - gap - height : below}px`;
  element.style.left = `${Math.min(Math.max(gap, box.left), document.documentElement.clientWidth - width - gap)}px`;
  window.addEventListener('scroll', hide, { capture: true, passive: true, once: true });
}

function hide(): void {
  card.value?.hidePopover();
}

onBeforeUnmount(() => window.removeEventListener('scroll', hide, { capture: true }));
</script>

<style scoped>
.mod-term { text-decoration: underline dotted; text-underline-offset: 3px; cursor: help; }
.mod-peek { position: fixed; inset: auto; margin: 0; max-width: min(300px, calc(100vw - 16px)); padding: 8px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); color: var(--text); font-size: 12.5px; line-height: 1.4; text-align: left; box-shadow: 0 10px 28px #0008; pointer-events: none; }
</style>
