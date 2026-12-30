<template>
  <section class="rules page-body">
    <header class="page-head">
      <h1>Правила крафта</h1>
      <button type="button" @click="emit('back')">← Все предметы</button>
    </header>
    <p class="lead">PoE 2, патч {{ data.patch }}, сверено {{ data.checked.split('-').reverse().join('.') }}.</p>
    <CraftOdds />
    <table>
      <thead>
        <tr><th scope="col">Правило</th><th scope="col">Проверено</th><th scope="col">Источник</th></tr>
      </thead>
      <tbody v-for="[group, rules] in groups" :key="group">
        <tr class="group"><th scope="rowgroup" colspan="3">{{ group }}</th></tr>
        <tr v-for="rule in rules" :key="rule.id">
          <td><ItemText :text="rule.text" /></td>
          <td class="status" :class="{ weak: approximate.has(rule.status) }">{{ approximate.has(rule.status) ? `приблизительно: ${rule.status}` : rule.status }}</td>
          <td class="sources">
            <template v-for="source in rule.sources" :key="source">
              <a v-if="source.startsWith('https://')" :href="source" target="_blank" rel="noreferrer">{{ host(source) }}</a>
              <span v-else>{{ source.startsWith('src/') ? 'текст предмета' : source }}</span>
            </template>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup lang="ts">
import { craftRules as data } from './sim/index.ts';

import ItemText from '#shared/components/ItemText.vue';
import CraftOdds from './CraftOdds.vue';

const emit = defineEmits<{ back: [] }>();
const groups = Map.groupBy(data.rules, rule => rule.group);
const approximate = new Set(['гайд', 'спорно', 'не проверено']);
const host = (url: string) => new URL(url).hostname.replace(/^(?:www|beta)\./u, '');
</script>

<style scoped>
.rules { grid-area: 2 / 2 / 3 / -1; min-width: 0; overflow: auto; line-height: 1.5; }
.page-head { justify-content: space-between; }
.page-head button { border: 1px solid var(--line); background: var(--panel-raised); color: var(--text); padding: 7px 13px; border-radius: 11px; font: inherit; font-size: 14px; cursor: pointer; }
h1, p { margin: 0; }
.lead { color: var(--muted); font-size: 14px; }
table { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 8px; }
th, td { padding: 2px 6px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
thead th { color: var(--quiet); font-weight: 400; }
.group th { padding-top: 8px; font-weight: 700; }
.status { color: var(--muted); }
.status.weak { color: #ffda9c; }
.sources { color: var(--quiet); }
.sources > * { display: inline-block; margin-right: 6px; }
a { color: inherit; }
@media (max-width: 800px) { .rules { grid-area: 2 / 1; } }
</style>
