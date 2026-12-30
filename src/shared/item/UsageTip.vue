<template>
  <div class="usage" @mouseenter="hover = true" @mouseleave="hover = false" @focusout="pinned = false" @keydown.esc="pinned = hover = false">
    <button type="button" aria-label="Как использовать · How to use" :aria-expanded="pinned || hover" @click="pinned = !pinned">
      <Info :size="16" aria-hidden="true" />
    </button>
    <div v-if="pinned || hover" class="tip" role="note">
      <p v-if="usage.en" lang="en">{{ usage.en }}</p>
      <p v-if="usage.ru" lang="ru">{{ usage.ru }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Info } from 'lucide-vue-next';
import { ref } from 'vue';

defineProps<{ usage: { en?: string, ru?: string } }>();
// Hover shows it with a mouse; a tap pins it on a phone.
const hover = ref(false);
const pinned = ref(false);
</script>

<style scoped>
.usage { flex: none; }
button { display: grid; place-items: center; inline-size: 28px; block-size: 28px; padding: 0; border: 1px solid var(--stroke); border-radius: 50%; background: var(--panel); color: var(--muted); cursor: pointer; }
button:hover, button[aria-expanded=true] { color: var(--text); background: var(--panel-raised); }
/* Anchored to the whole block, so it never leaves the sidebar. No gap: the pointer can move into the text. */
.tip { position: absolute; z-index: 5; inset-inline: 0; inset-block-start: 28px; display: grid; gap: 10px; padding: 12px 14px; border: 1px solid var(--stroke); border-radius: 10px; background: var(--card); box-shadow: 0 8px 24px #0008; }
p { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--text); }
</style>
