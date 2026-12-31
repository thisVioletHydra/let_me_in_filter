<template>
  <dialog ref="panel" class="annotation-dialog" aria-labelledby="annotation-title" @click.self="panel?.close()">
    <div v-if="entry" class="annotation-content">
      <header><span class="annotation-art"><img v-if="entry.art" :src="base + 'unique-icons/' + entry.art" alt=""><Info v-else :size="34" /></span>
        <div><h2 id="annotation-title">{{ name }}</h2><p v-if="!english && entry.ru">{{ entry.ru }}</p><small>{{ local(entry.kind) }}</small></div>
        <button type="button" class="close-info" autofocus :aria-label="english ? 'Close' : 'Закрыть'" @click="panel?.close()"><X :size="20" /></button>
      </header>
      <p>{{ local(entry.description) }}</p>
      <a v-if="entry.url" :href="entry.url" target="_blank" rel="noopener noreferrer">PoE2DB <ExternalLink :size="15" /></a>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import type { Phrase } from './secrets.ts';

import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { ExternalLink, Info, X } from 'lucide-vue-next';
import { english } from '#i18n/locale.ts';
import { annotations } from './annotations.ts';

const base = import.meta.env.BASE_URL;
const panel = useTemplateRef<HTMLDialogElement>('panel');
const name = ref('');
const entry = computed(() => annotations[name.value]);
const local = (phrase: Phrase) => english ? phrase.en : phrase.ru;
async function open(item: string): Promise<void> {
  if (annotations[item] === null || annotations[item] === undefined)
    return;

  name.value = item;
  await nextTick();
  if (!panel.value?.open)
    panel.value?.showModal();
}

defineExpose({ open });
</script>

<style scoped>
.annotation-dialog { width: min(480px, calc(100vw - 32px)); padding: 0; border: 1px solid var(--stroke); border-radius: 16px; color: inherit; background: var(--panel); max-height: 85dvh; box-sizing: border-box; }
.annotation-dialog::backdrop { background: rgb(5 8 16 / .72); }
.annotation-content { padding: 20px; }
.annotation-content header { display: flex; align-items: center; gap: 12px; }
.annotation-art { width: 76px; height: 88px; flex: none; display: grid; place-items: center; background: var(--well); border-radius: 10px; color: var(--accent); }
.annotation-art img { width: 68px; height: 80px; object-fit: contain; }
.annotation-content h2 { color: var(--gold); font-size: 19px; margin: 0; }
.annotation-content p { line-height: 1.55; }
.annotation-content header p { margin: 3px 0; }
.annotation-content header small { color: var(--muted); }
.close-info { margin-left: auto; align-self: start; width: 44px; height: 44px; display: grid; place-items: center; flex: none; background: none; border: none; color: var(--accent); cursor: pointer; }
.annotation-content a { color: var(--accent); display: inline-flex; gap: 7px; align-items: center; min-height: 44px; }
</style>
