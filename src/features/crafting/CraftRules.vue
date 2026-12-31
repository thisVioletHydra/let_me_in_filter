<template>
  <section class="rules page-body">
    <header class="page-head">
      <h1>Правила крафта</h1>
      <button type="button" @click="emit('back')">← Все предметы</button>
    </header>
    <p class="lead">PoE 2, патч {{ data.patch }}, сверено {{ data.checked.split('-').reverse().join('.') }}.</p>
    <CraftOdds />
    <p v-if="compact" class="hint">{{ label('Открой правило, чтобы прочитать подробности и источник.', 'Open a rule to read the details and source.') }}</p>
    <div v-if="compact" class="rule-list">
      <section v-for="[group, rules] in groups" :key="group">
        <h2>{{ group }}</h2>
        <details v-for="rule in rules" :key="rule.id" class="rule-card" :data-rule="rule.id">
          <summary>
            <span><strong>{{ ruleSummary(rule.id, rule.text, english) }}</strong><small class="status" :class="{ weak: approximate.has(rule.status) }">{{ statusText(rule.status) }}</small></span>
            <ChevronDown :size="19" aria-hidden="true" />
          </summary>
          <div class="details">
            <p><ItemText :text="rule.text" /></p>
            <div class="sources">
              <b>{{ label('Источник:', 'Source:') }}</b>
              <template v-for="source in rule.sources" :key="source">
                <a v-if="source.startsWith('https://')" :href="source" target="_blank" rel="noreferrer">{{ host(source) }}</a>
                <span v-else>{{ source.startsWith('src/') ? 'текст предмета' : source }}</span>
              </template>
              <span v-if="!rule.sources.length">{{ label('Не указан', 'Not provided') }}</span>
            </div>
          </div>
        </details>
      </section>
    </div>
    <table v-else>
      <thead>
        <tr><th scope="col">Правило</th><th scope="col">Проверено</th><th scope="col">Источник</th></tr>
      </thead>
      <tbody v-for="[group, rules] in groups" :key="group">
        <tr class="group"><th scope="rowgroup" colspan="3">{{ group }}</th></tr>
        <tr v-for="rule in rules" :key="rule.id" :data-rule="rule.id">
          <td><ItemText :text="rule.text" /></td>
          <td class="status" :class="{ weak: approximate.has(rule.status) }">{{ statusText(rule.status) }}</td>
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
import { ChevronDown } from 'lucide-vue-next';
import { onBeforeUnmount, ref } from 'vue';
import { english } from '#i18n/locale.ts';
import { craftRules as data } from './sim/index.ts';
import { ruleSummary } from './rules-summary.ts';

import ItemText from '#shared/components/ItemText.vue';
import CraftOdds from './CraftOdds.vue';

const emit = defineEmits<{ back: [] }>();
const groups = Map.groupBy(data.rules, rule => rule.group);
const approximate = new Set(['гайд', 'спорно', 'не проверено']);
const statusText = (status: string) => approximate.has(status) ? `приблизительно: ${status}` : status;
const host = (url: string) => new URL(url).hostname.replace(/^(?:www|beta)\./u, '');
const label = (ru: string, en: string) => english ? en : ru;
const media = matchMedia('(max-width: 800px)');
const compact = ref(media.matches);
const resize = () => compact.value = media.matches;
media.addEventListener('change', resize);
onBeforeUnmount(() => media.removeEventListener('change', resize));
</script>

<style scoped>
.rules { grid-area: 2 / 2 / 3 / -1; min-width: 0; overflow: auto; line-height: 1.5; }
.page-head { justify-content: space-between; }
.page-head button { border: 1px solid var(--line); background: var(--panel-raised); color: var(--text); padding: 7px 13px; border-radius: 11px; font: inherit; font-size: 14px; cursor: pointer; }
h1, p { margin: 0; }
.lead, .hint { color: var(--muted); font-size: 14px; }
.hint { margin: 16px 0 12px; }
table { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 13px; }
th, td { padding: 9px 10px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
thead th:nth-child(2) { width: 18%; }
thead th:nth-child(3) { width: 16%; }
thead th { color: var(--quiet); font-weight: 400; }
.group th { padding-top: 15px; font-weight: 700; }
.status { color: var(--muted); }
.status.weak { color: #ffda9c; }
.sources { color: var(--quiet); overflow-wrap: anywhere; }
.sources > * { display: inline-block; margin-right: 6px; }
a { color: inherit; text-underline-offset: 3px; }
.rule-list section { margin: 0 0 18px; }
.rule-list h2 { font-size: 16px; margin: 0 0 8px; }
.rule-card { margin-bottom: 7px; border: 1px solid var(--stroke); border-radius: 10px; background: var(--panel); }
.rule-card summary { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 12px; min-height: 44px; cursor: pointer; list-style: none; }
.rule-card summary::-webkit-details-marker { display: none; }
.rule-card summary > span { display: grid; gap: 5px; }
.rule-card summary strong { font-size: 14px; font-weight: 600; line-height: 1.38; }
.rule-card summary small { font-size: 12px; }
.rule-card summary svg { flex: none; color: var(--accent); }
.rule-card[open] summary svg { transform: rotate(180deg); }
.rule-card summary:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.details { border-top: 1px solid var(--stroke); padding: 12px; font-size: 14px; line-height: 1.55; overflow-wrap: anywhere; }
.details p { margin: 0 0 10px; }
.details .sources { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 9px; font-size: 12px; }
.details .sources a { display: inline-flex; align-items: center; min-height: 44px; color: var(--accent); }
@media (max-width: 800px) { .rules { grid-area: 2 / 1; } }
</style>
