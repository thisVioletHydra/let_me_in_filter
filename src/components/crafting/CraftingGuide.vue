<template>
  <section class="crafting-page" aria-labelledby="crafting-title">
    <div class="inner page-body">
      <header class="page-head">
        <h1 id="crafting-title">Крафт</h1>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <template v-for="section in guide.sections" :key="section.title">
        <h2>{{ section.title }}</h2>
        <component :is="section.ordered ? 'ol' : 'ul'" v-if="section.items">
          <li v-for="text in section.items" :key="text"><ItemText :text="text" /></li>
        </component>
        <dl v-if="section.rows">
          <template v-for="[name, text] in section.rows" :key="name">
            <dt><ItemText :text="name!" /></dt>
            <dd><ItemText :text="text!" /></dd>
          </template>
        </dl>
        <p v-if="section.note" class="note">{{ section.note }}</p>
      </template>

      <p class="note">Источники: <template v-for="(source, index) in guide.sources" :key="source.url">{{ index ? ', ' : '' }}<a :href="source.url" target="_blank" rel="noopener">{{ source.label }}</a></template>.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';

import data from '../../data/crafting-guide.json';
import ItemText from '../shared/ItemText.vue';

const emit = defineEmits<{ back: [] }>();
const guide: {
  sections: { title: string, ordered?: boolean, items?: string[], rows?: string[][], note?: string }[],
  sources: { label: string, url: string }[],
} = data;
</script>

<style scoped>
.crafting-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.6; }
.inner { max-width: 820px; margin: 0 auto; padding: 20px clamp(16px, 4vw, 56px) 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
#app .page-head { margin-bottom: 20px; }
h1 { margin: 0; font-size: 22px; }
h2 { margin: 28px 0 10px; font-size: 18px; }
a { color: var(--text); text-underline-offset: 3px; }
.back { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 999px; background: var(--card); color: inherit; cursor: pointer; }
ul, ol { margin: 0; padding-left: 22px; }
li { margin: 6px 0; }
dl { display: grid; grid-template-columns: minmax(0, max-content) minmax(0, 1fr); margin: 0; }
dt, dd { margin: 0; padding: 8px 0; border-bottom: 1px solid var(--stroke); }
dt { padding-right: 20px; }
.note { color: var(--muted); font-size: 12.5px; }
@media (max-width: 800px) { .crafting-page { grid-area: 2 / 1; } }
@media (max-width: 540px) { dl { grid-template-columns: minmax(0, 1fr); } dt { padding-bottom: 0; border: 0; } dd { padding-top: 2px; } }
</style>
