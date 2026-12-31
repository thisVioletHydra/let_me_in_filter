<template>
  <button ref="trigger" class="game-term talent" type="button" :popovertarget="popoverId"
    :aria-label="(english ? 'About talent: ' : 'О таланте: ') + name" aria-haspopup="dialog" :aria-expanded="opened"
    :title="english ? 'Open talent details' : 'Подробнее о таланте'">
    <img :src="asset(term.asset)" alt="" loading="lazy" draggable="false">
    <span lang="en">{{ name }}</span><Info :size="13" aria-hidden="true" class="hint-icon" />
  </button>
  <span :id="popoverId" ref="card" class="talent-card" popover="auto" role="dialog" :aria-labelledby="titleId"
    @beforetoggle="beforeToggle" @toggle="onToggle">
    <span class="card-head">
      <img :src="asset(term.asset)" alt="" draggable="false">
      <span class="title-group">
        <small>{{ english ? 'Passive skill' : 'Пассивное умение' }}</small>
        <strong :id="titleId" lang="en">{{ name }}</strong>
        <span v-if="!english && term.ru" class="local-name">{{ term.ru }}</span>
      </span>
      <button type="button" class="close-card" :aria-label="english ? 'Close talent details' : 'Закрыть карточку таланта'" @click="close">
        <X :size="17" aria-hidden="true" />
      </button>
    </span>
    <span class="context">{{ context }}</span>
    <span v-if="!english && term.stats?.length" class="details">
      <b>Свойства в дереве</b>
      <span v-for="stat in term.stats" :key="stat">{{ stat }}</span>
    </span>
    <span v-if="term.variants?.length" class="details">
      <b>{{ english ? 'Available choices' : 'Варианты выбора' }}</b>
      <span v-for="variant in term.variants" :key="variant.en" lang="en">{{ variant.en }}<template v-if="!english"> · {{ variant.ru }}</template></span>
    </span>
    <span class="copy-hint">{{ english ? 'Paste the English name into the passive tree search.' : 'Вставь английское название в поиск дерева навыков.' }}</span>
    <button type="button" class="copy-name" :class="{ copied: copyState === 'copied' }" @click="copy">
      <Check v-if="copyState === 'copied'" :size="16" aria-hidden="true" /><Copy v-else :size="16" aria-hidden="true" />
      {{ copyState === 'copied' ? english ? 'Copied' : 'Скопировано' : english ? 'Copy English name' : 'Копировать название (EN)' }}
    </button>
    <span v-if="copyState === 'error'" class="copy-error" role="status">{{ english ? 'Clipboard unavailable. Select and copy the name above.' : 'Буфер недоступен. Выдели и скопируй название выше.' }}</span>
    <span v-else-if="copyState === 'copied'" class="sr-only" role="status">{{ english ? 'Name copied to clipboard' : 'Название скопировано в буфер' }}</span>
  </span>
</template>

<script setup lang="ts">
import type { Term } from './mechanic-visuals.ts';

import { Check, Copy, Info, X } from 'lucide-vue-next';
import { ref, useId, useTemplateRef } from 'vue';
import { english } from '#i18n/locale.ts';
import { asset } from './mechanic-visuals.ts';

const props = defineProps<{ name: string, term: Term, context: string }>();
const popoverId = 'talent-' + useId();
const titleId = popoverId + '-title';
const trigger = useTemplateRef<HTMLButtonElement>('trigger');
const card = useTemplateRef<HTMLElement>('card');
const opened = ref(false);
const copyState = ref<'idle' | 'copied' | 'error'>('idle');

function position(): void {
  if (!trigger.value || !card.value) return;

  const rect = trigger.value.getBoundingClientRect();
  const width = Math.min(360, window.innerWidth - 24);
  const height = card.value.offsetHeight || 230;
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
  const top = rect.bottom + height + 20 <= window.innerHeight
    ? rect.bottom + 8
    : Math.max(12, rect.top - height - 8);

  card.value.style.left = left + 'px';
  card.value.style.top = top + 'px';
}

function beforeToggle(event: ToggleEvent): void {
  if (event.newState === 'open') {
    copyState.value = 'idle';
    position();
  }
}

function onToggle(event: ToggleEvent): void {
  opened.value = event.newState === 'open';
  if (opened.value) position();
}

function close(): void {
  card.value?.hidePopover();
  trigger.value?.focus({ preventScroll: true });
}

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.name);
    copyState.value = 'copied';
  } catch {
    copyState.value = 'error';
  }
}
</script>

<style scoped>
.game-term { display:inline; font:inherit; font-weight:650; white-space:normal; }
.talent { padding:0; border:0; border-radius:3px; background:none; color:var(--accent); cursor:pointer; text-align:left; }
.talent img { display:inline-block; width:1.6em; height:1.6em; object-fit:contain; vertical-align:-.43em; margin-inline-end:.36em; border-radius:3px; }
.talent:is(:hover,[aria-expanded="true"]) { text-decoration:underline; text-underline-offset:3px; }
.talent:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.hint-icon { vertical-align:-.1em; margin-inline-start:4px; opacity:.85; }
.talent-card { position:fixed; inset:auto; margin:0; width:min(360px,calc(100vw - 24px)); max-height:calc(100dvh - 24px); overflow:auto; box-sizing:border-box; border:1px solid var(--line-hover); border-radius:14px; background:var(--panel-raised); color:var(--text); box-shadow:0 12px 42px #0009; padding:16px; font:inherit; line-height:1.5; font-size:13px; text-align:left; overflow-wrap:anywhere; }
.talent-card:popover-open { display:grid; gap:12px; }
.card-head { display:flex; align-items:flex-start; gap:10px; min-width:0; }
.card-head>img { flex:none; width:44px; height:44px; border-radius:8px; object-fit:contain; }
.title-group { display:grid; gap:2px; min-width:0; flex:1; }
.title-group small { color:var(--muted); font-size:11px; }
.title-group strong { color:var(--accent); font-size:15px; line-height:1.35; user-select:text; }
.local-name { color:var(--muted); font-size:12px; }
.close-card { display:grid; place-items:center; flex:none; width:30px; height:30px; padding:0; border:0; background:none; color:var(--muted); border-radius:6px; cursor:pointer; }
.close-card:hover { background:var(--well); color:var(--text); }
.context { color:var(--text); }
.details { border-top:1px solid var(--line); padding-top:9px; display:grid; gap:6px; color:var(--muted); }
.details b { color:var(--text); }
.copy-hint { color:var(--muted); font-size:12px; line-height:1.4; }
.copy-name { display:flex; justify-content:center; align-items:center; gap:8px; min-height:42px; border-radius:9px; background:var(--well); color:var(--text); border:1px solid var(--line-hover); padding:8px 12px; cursor:pointer; font:inherit; font-weight:650; }
.copy-name:hover,.copy-name:focus-visible { border-color:var(--accent); }
.copy-name.copied { color:var(--good,#8dd7b2); border-color:var(--good,#8dd7b2); }
.copy-error { color:var(--muted); font-size:12px; }
.sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; border:0; }
@media(max-width:800px) { .talent-card { top:auto!important; left:12px!important; right:12px; bottom:12px; width:auto; max-height:calc(100dvh - 24px); } }
</style>
