<template>
  <figure class="item-lore" :style="edge ? { '--edge': edge } : undefined">
    <figcaption>
      <b>{{ info.ru }}</b>
      <span v-if="meta" class="lore-meta" :title="meta">{{ meta }}</span>
      <button v-if="foldable && !expanded" type="button" class="text-button lore-more" @click="open = !open">{{ showing ? 'свернуть' : 'подробнее' }}</button>
    </figcaption>
    <ul v-if="shown.length" :class="{ folded: !showing }">
      <li v-for="line in shown" :key="line"><ItemText :text="line" /></li>
    </ul>
    <blockquote v-if="info.flavour && showing"><ItemText :text="info.flavour" /></blockquote>
    <p v-if="info.hint" class="lore-hint" :class="{ folded: !showing }" :title="showing ? undefined : info.hint"><ItemText :text="info.hint" /></p>
  </figure>
</template>

<script setup lang="ts">
import type { ItemDescription } from '#build/studio-descriptions.ts';

import { computed, ref, watch } from 'vue';

import ItemText from '#shared/components/ItemText.vue';

const props = defineProps<{ info: ItemDescription, edge?: string, expanded?: boolean }>();

// Folded, the card keeps one main line and a one-line hint so the scene keeps its place without scrolling.
const open = ref(false);
watch(() => props.info, () => {
  open.value = false;
});

const meta = computed(() => [props.info.kind, props.info.requires?.replace(/^Требуется:\s*/u, 'требуется ')].filter(Boolean).join(' · '));
const showing = computed(() => props.expanded || open.value);
const shown = computed(() => showing.value ? props.info.stats : props.info.stats.filter((line) => !line.startsWith('Категория:')).slice(0, 1));
const foldable = computed(() => props.info.stats.length > 1 || props.info.flavour !== undefined || (props.info.stats[0]?.length ?? 0) > 110 || (props.info.hint?.length ?? 0) > 90);
</script>

<style scoped>
.item-lore {
  --edge: #8f9bd6;
  position: relative;
  display: grid;
  gap: 3px;
  margin: 4px 0 0;
  padding: 6px 14px 7px 16px;
  border-inline-start: 3px solid var(--edge);
  border-radius: 4px 10px 10px 4px;
  background:
    radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--edge) 16%, transparent), transparent 60%),
    linear-gradient(90deg, #ffffff08, transparent);
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--muted);
}
.item-lore::before {
  content: '“';
  position: absolute;
  inset: -6px 10px auto auto;
  font: 700 54px/1 Georgia, 'Times New Roman', serif;
  color: color-mix(in srgb, var(--edge) 35%, transparent);
  pointer-events: none;
}
figcaption { display: flex; align-items: baseline; gap: 10px; min-inline-size: 0; padding-inline-end: 28px; }
figcaption b { flex-shrink: 0; }
.lore-meta { min-inline-size: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
figcaption b { color: var(--text); font-size: 13.5px; font-weight: 700; }
ul { display: grid; gap: 1px; margin: 0; padding: 0; list-style: none; color: var(--text); }
li { white-space: pre-line; }
li::before { content: '◆'; margin-inline-end: 6px; font-size: 8px; vertical-align: 2px; color: var(--edge); }
li:has(> button)::before { content: none; }
blockquote { margin: 2px 0 0; font: italic 13px/1.45 Georgia, 'Times New Roman', serif; color: #b9a98a; white-space: pre-line; }
.lore-hint { margin: 0; font-size: 11.5px; font-style: italic; white-space: pre-line; opacity: .85; }
.folded li, .lore-hint.folded { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; white-space: normal; }
.lore-hint.folded { -webkit-line-clamp: 1; }
.lore-more { flex-shrink: 0; margin-inline-start: auto; padding: 0; font-size: 11.5px; }
</style>
