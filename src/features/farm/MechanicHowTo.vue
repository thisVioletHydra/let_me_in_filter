<template>
  <section class="how-to" :class="{ compact }" :data-mechanic="id">
    <div class="columns">
      <div>
        <h3><PlayCircle :size="18" aria-hidden="true" />Как играть</h3>
        <ol>
          <li v-for="(step, index) in entry.steps" :key="index">
            <span class="step-icon" aria-hidden="true">
              <img :src="asset(stepAssets[id]![index]!)" alt="" loading="lazy" draggable="false">
              <span class="number">{{ index + 1 }}</span>
            </span>
            <MechanicPhrase :text="english ? step.en : step.ru" />
          </li>
        </ol>
      </div>
      <div>
        <h3><Lightbulb :size="18" aria-hidden="true" />Важные нюансы</h3>
        <DeliriumCompass v-if="id === 'delirium'" class="inline-compass" />
        <ul class="tips">
          <li v-for="(tip, index) in entry.tips" :key="index">
            <MechanicPhrase :text="english ? tip.en : tip.ru" />
          </li>
        </ul>
      </div>
    </div>
    <div v-if="entry.colors?.length" class="colors">
      <h3><Sparkles :size="18" aria-hidden="true" />Цвета осколков зеркал</h3>
      <ul class="mirror-colors">
        <li v-for="(color, index) in entry.colors" :key="index"><img class="mirror-icon" :src="asset(mirrorAssets[color.color!]!)" alt="" loading="lazy" draggable="false"><MechanicPhrase :text="english ? color.en : color.ru" /></li>
      </ul>
    </div>
    <div v-if="legend" class="legend">
      <h3><BookOpen :size="18" aria-hidden="true" />{{ english ? legend.en : legend.title }}</h3>
      <ul class="legend-cards">
        <li v-for="card in legend.cards" :key="card.title">
          <div class="card-icons">
            <img v-for="extra in card.extraAssets ?? []" :key="extra" :src="asset(extra)" alt="" loading="lazy" draggable="false">
            <img :src="asset(card.asset)" alt="" loading="lazy" draggable="false">
          </div>
          <div class="card-copy"><strong lang="en">{{ card.title }}</strong><MechanicPhrase :text="english ? card.en : card.ru" /></div>
        </li>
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
import { BookOpen, ExternalLink, Lightbulb, PlayCircle, Sparkles } from 'lucide-vue-next';
import { english } from '#i18n/locale.ts';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { asset, legends, mirrorAssets, stepAssets } from './mechanic-visuals.ts';

import MechanicPhrase from './MechanicPhrase.vue';
import DeliriumCompass from './DeliriumCompass.vue';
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
const legend = computed(() => legends[props.id]);
</script>

<style scoped>
.how-to { display:grid; gap:12px; padding:clamp(16px,2.2cqw,24px); border:1px solid var(--line); border-radius:14px; background:var(--panel); min-width:0; }
.columns { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:clamp(18px,3cqw,36px); }
.columns>div { min-width:0; }
.inline-compass { margin-bottom:14px; }
h3 { display:flex; align-items:center; gap:9px; margin:0 0 15px; font-size:17px; color:var(--text); }
h3 svg { flex:none; color:var(--accent); }
ol,ul { list-style:none; margin:0; padding:0; display:grid; gap:13px; }
li { display:flex; align-items:flex-start; gap:10px; color:var(--text); font-size:14px; line-height:1.6; overflow-wrap:anywhere; }
li > .mechanic-phrase { min-width:0; }
.step-icon { flex:none; position:relative; display:grid; place-items:center; width:45px; height:45px; border:1px solid var(--stroke); border-radius:10px; background:var(--well); }
.step-icon img { width:35px; height:35px; object-fit:contain; }
.number { position:absolute; bottom:-5px; right:-5px; display:grid; place-items:center; width:19px; height:19px; border:1px solid var(--line-hover); border-radius:50%; background:var(--panel-raised); color:var(--text); font-weight:700; font-size:10px; line-height:1; }
.tips li::before { content:''; flex:none; block-size:6px; inline-size:6px; border-radius:50%; background:var(--accent); margin:9px 4px 0; }
.colors { border-top:1px solid var(--line); padding-top:15px; }
.mirror-colors { grid-template-columns:repeat(6,minmax(0,1fr)); gap:10px; }
.mirror-colors li { grid-column:span 2; border:1px solid var(--line); border-radius:10px; padding:12px; }
.mirror-colors li:nth-last-child(-n+2) { grid-column:span 3; }
.mirror-icon { flex:none; width:40px; height:40px; object-fit:contain; }
.legend { border-top:1px solid var(--line); padding-top:15px; }
.legend-cards { grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr)); gap:10px; align-items:stretch; }
.legend-cards li { align-items:flex-start; padding:12px; border:1px solid var(--line); border-radius:10px; background:var(--well); min-width:0; }
.card-icons { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:4px; flex:none; width:44px; }
.card-icons img { width:44px; height:44px; object-fit:contain; }
.card-icons:has(img:nth-child(2)) { width:72px; gap:0; flex-wrap:nowrap; }
.card-icons:has(img:nth-child(2)) img { width:24px; height:36px; transform:scale(1.25); }
.card-copy { display:grid; min-width:0; gap:4px; font-size:13px; color:var(--muted); line-height:1.5; }
.card-copy strong { font-size:13px; line-height:1.4; color:var(--text); }
.mechanic-sources { border-top:1px solid var(--line); padding-top:5px; }
summary { min-height:40px; align-content:center; cursor:pointer; color:var(--muted); font-size:13px; }
.source-links { display:flex; flex-wrap:wrap; gap:12px 18px; padding:6px 0; }
a { display:inline-flex; align-items:center; gap:5px; color:var(--accent); text-decoration:none; font-size:13px; max-width:100%; overflow-wrap:anywhere; }
a svg { flex:none; }
.compact { padding:0; border:0; background:none; }
.compact .columns { grid-template-columns:1fr; gap:18px; }
.compact li { font-size:13px; }
.compact .step-icon { width:36px; height:36px; }
.compact .step-icon img { width:28px; height:28px; }
.compact .legend-cards { grid-template-columns:1fr; }
@container(max-width:710px) { .columns,.mirror-colors { grid-template-columns:1fr; } .columns { gap:24px; } .mirror-colors li:nth-child(n) { grid-column:span 1; } }
@media(max-width:800px) { .columns,.mirror-colors { grid-template-columns:1fr; } .columns { gap:24px; } .mirror-colors li:nth-child(n) { grid-column:span 1; } }
</style>
