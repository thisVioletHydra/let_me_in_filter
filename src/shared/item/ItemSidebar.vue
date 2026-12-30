<template>
  <article class="item-sidebar">
    <header>
      <div class="crumb"><slot name="crumbs" /></div>
      <ShareLink :url="shareUrl" />
      <slot name="actions" />
    </header>
    <div class="title">
      <slot name="icon" />
      <h1 class="pair"><span lang="en">{{ name.en }}</span><span lang="ru">{{ name.ru }}</span></h1>
    </div>
    <section>
      <h3>Где взять · How to get</h3>
      <p class="where">{{ source }}</p>
      <slot name="source" />
    </section>
    <section>
      <h3>Что это · What it is</h3>
      <div class="about">
        <div>
          <p v-for="(row, index) in facts" :key="index" class="pair facts"><span lang="en">{{ row.en }}</span><span lang="ru">{{ row.ru }}</span></p>
        </div>
        <UsageTip v-if="usage" :key="name.en" :usage="usage" />
      </div>
    </section>
    <section v-if="lines.length || $slots.about">
      <h3>Описание · Description</h3>
      <p v-for="(row, index) in lines" :key="index" class="pair line" :class="{ hit: row.hit }"><span lang="en">{{ row.en }}</span><span lang="ru">{{ row.ru }}</span></p>
      <slot name="about" />
    </section>
    <section>
      <h3>Цена · Price</h3>
      <slot name="price" />
    </section>
    <section>
      <h3>Полезное · Useful</h3>
      <slot name="useful" />
      <p class="links">
        <a :href="wikiUrl" target="_blank" rel="noopener noreferrer">PoE2 Wiki ↗</a>
        <a :href="dbUrl" target="_blank" rel="noopener noreferrer">PoE2DB ↗</a>
      </p>
    </section>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import ShareLink from './ShareLink.vue';
import UsageTip from './UsageTip.vue';

type Pair = { en?: string, ru?: string, hit?: boolean };

const props = defineProps<{
  name: Pair,
  facts: Pair[],
  lines: Pair[],
  source: string,
  usage?: Pair,
  shareUrl: string,
  // poe2db path when it differs from the English name.
  dbPath?: string,
}>();

// Both sites address items by English name with spaces as underscores; poe2db also drops apostrophes.
const wikiUrl = computed(() => `https://www.poe2wiki.net/wiki/${encodeURIComponent((props.name.en ?? '').replaceAll(' ', '_'))}`);
const dbUrl = computed(() => props.dbPath
  ? `https://poe2db.tw/ru/${props.dbPath}`
  : `https://poe2db.tw/ru/${encodeURIComponent((props.name.en ?? '').replace(/ \(Level \d+\)$/u, '').replaceAll(/['’]/gu, '').replaceAll(' ', '_'))}`);
</script>

<style scoped>
.item-sidebar { display: grid; gap: 18px; align-content: start; min-inline-size: 0; overflow-wrap: anywhere; }
header { display: flex; align-items: center; gap: 8px; }
.crumb { flex: 1; min-inline-size: 0; font-size: 12px; color: var(--muted); }
.title { display: grid; gap: 10px; justify-items: start; }
.pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 0; hyphens: auto; }
h1 { font-size: 21px; line-height: 1.25; margin: 0; letter-spacing: -.3px; }
h1 [lang=ru] { color: var(--muted); font-weight: 500; font-size: .85em; }
section { display: grid; gap: 8px; border-block-start: 1px solid var(--line); padding-block-start: 12px; min-inline-size: 0; }
h3 { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--quiet); }
p { margin: 0; line-height: 1.55; color: var(--muted); }
.line, .where { color: var(--text); font-size: 13.5px; }
.about { position: relative; display: flex; gap: 8px; align-items: start; }
.about > div:first-child { flex: 1; display: grid; gap: 8px; min-inline-size: 0; }
.line.hit { color: #ffe0a8; }
.links { display: flex; flex-wrap: wrap; gap: 14px; }
a { color: var(--accent); }
</style>
