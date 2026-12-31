<template>
  <section class="how-to" :class="{ compact }" :data-mechanic="id">
    <div class="columns">
      <div>
        <h3><PlayCircle :size="18" aria-hidden="true" />Как играть</h3>
        <ol>
          <li v-for="(step, index) in entry.steps" :key="index">
            <span class="number" aria-hidden="true">{{ index + 1 }}</span>
            <ItemText :text="step.ru" />
          </li>
        </ol>
      </div>
      <div>
        <h3><Lightbulb :size="18" aria-hidden="true" />Важные нюансы</h3>
        <ul class="tips">
          <li v-for="(tip, index) in entry.tips" :key="index">
            <ItemText :text="tip.ru" />
          </li>
        </ul>
      </div>
    </div>
    <div v-if="entry.colors?.length" class="colors">
      <h3><Sparkles :size="18" aria-hidden="true" />Цвета осколков зеркал</h3>
      <ul class="mirror-colors">
        <li v-for="(color, index) in entry.colors" :key="index"><span class="mirror-dot" :class="color.color" aria-hidden="true"></span><ItemText :text="color.ru" /></li>
      </ul>
    </div>
    <details class="mechanic-sources">
      <summary>Источники по правилам механики · 1.0.1</summary>
      <div class="source-links">
        <a v-for="source in entry.sources" :key="source.url" :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }} <ExternalLink :size="14" aria-hidden="true" /></a>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ExternalLink, Lightbulb, PlayCircle, Sparkles } from 'lucide-vue-next';
import { english } from '#i18n/locale.ts';
import { registerPhrases } from '#i18n/translate-dom.ts';

import ItemText from '#shared/components/ItemText.vue';
import rules from './data/mechanic-how-to.json';

type Phrase = { ru: string, en: string, color?: string };
type Entry = { steps: Phrase[], tips: Phrase[], colors?: Phrase[], sources: { title: string, url: string }[] };

const entries: Record<string, Entry> = rules;

if (english) {
  registerPhrases({
    'Как играть': 'How to play',
    'Важные нюансы': 'Important details',
    'Цвета осколков зеркал': 'Mirror shard colours',
    'Источники по правилам механики · 1.0.1': 'Mechanic rules and sources · 1.0.1',
    'Маршруты фарма': 'Farming routes',
    'Как проходит механика': 'How the mechanic works',
    'Подробнее о механике': 'How the mechanic works',
    ...Object.fromEntries(Object.values(entries).flatMap(entry => [...entry.steps, ...entry.tips, ...entry.colors ?? []].map(phrase => [phrase.ru, phrase.en]))),
  });
}

const props = defineProps<{ id: string, compact?: boolean }>();
const entry = computed(() => entries[props.id]!);
</script>

<style scoped>
.how-to { display:grid; gap:12px; padding:clamp(16px,2.2cqw,24px); border:1px solid var(--line); border-radius:14px; background:var(--panel); min-width:0; }
.columns { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:clamp(18px,3cqw,36px); }
.columns>div { min-width:0; }
h3 { display:flex; align-items:center; gap:9px; margin:0 0 15px; font-size:17px; color:var(--text); }
h3 svg { flex:none; color:var(--accent); }
ol,ul { list-style:none; margin:0; padding:0; display:grid; gap:13px; }
li { display:flex; align-items:flex-start; gap:10px; color:var(--text); font-size:14px; line-height:1.6; overflow-wrap:anywhere; }
li > .item-text { min-width:0; }
.number { flex:none; width:25px; height:25px; display:grid; place-items:center; border:1px solid var(--stroke); border-radius:50%; font-size:12px; font-weight:700; color:var(--accent); }
.tips li::before { content:''; flex:none; block-size:6px; inline-size:6px; border-radius:50%; background:var(--accent); margin:9px 4px 0; }
.colors { border-top:1px solid var(--line); padding-top:15px; }
.mirror-colors { grid-template-columns:repeat(6,minmax(0,1fr)); gap:10px; }
.mirror-colors li { grid-column:span 2; border:1px solid var(--line); border-radius:10px; padding:12px; }
.mirror-colors li:nth-last-child(-n+2) { grid-column:span 3; }
.mirror-dot { flex:none; width:12px; height:12px; border-radius:50%; margin:6px 1px 0; border:1px solid #ffffff55; }
.mirror-dot.neutral { background:#9eabb6; }
.mirror-dot.gold { background:#ffb84a; }
.mirror-dot.purple { background:#b177ee; }
.mirror-dot.teal { background:#48b9ab; }
.mirror-dot.red { background:#e85b6a; }
.mechanic-sources { border-top:1px solid var(--line); padding-top:5px; }
summary { min-height:40px; align-content:center; cursor:pointer; color:var(--muted); font-size:13px; }
.source-links { display:flex; flex-wrap:wrap; gap:12px 18px; padding:6px 0; }
a { display:inline-flex; align-items:center; gap:5px; color:var(--accent); text-decoration:none; font-size:13px; max-width:100%; overflow-wrap:anywhere; }
a svg { flex:none; }
.compact { padding:0; border:0; background:none; }
.compact .columns { grid-template-columns:1fr; gap:18px; }
.compact li { font-size:13px; }
@container(max-width:710px) { .columns,.mirror-colors { grid-template-columns:1fr; } .columns { gap:24px; } .mirror-colors li:nth-child(n) { grid-column:span 1; } }
@media(max-width:800px) { .columns,.mirror-colors { grid-template-columns:1fr; } .columns { gap:24px; } .mirror-colors li:nth-child(n) { grid-column:span 1; } }
</style>
