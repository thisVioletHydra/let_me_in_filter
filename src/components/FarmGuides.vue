<template>
  <section class="farm-guides">
    <header>
      <h1>Стратегии фарма</h1>
      <button v-if="current" @click="current = null">← Все гайды</button>
      <button v-else @click="emit('back')">← Все предметы</button>
    </header>

    <table v-if="!current">
      <caption>Патч 1.0, от самого дешёвого входа к самому сложному. Цифры — оценки игроков, не проверены.</caption>
      <thead>
        <tr><th>#</th><th>Гайд</th><th>Вход</th><th>Сложность</th><th>Дивайны в час</th></tr>
      </thead>
      <tbody>
        <tr v-for="(guide, index) in strategies" :key="guide.name" tabindex="0" @click="current = guide" @keydown.enter="current = guide">
          <td>{{ index + 1 }}</td>
          <td><strong>{{ guide.name }}</strong><small>{{ guide.level }}</small></td>
          <td>{{ guide.entry }}</td>
          <td><span class="effort" :data-effort="guide.effort">{{ guide.effort }}/10</span></td>
          <td>{{ guide.perHour }}</td>
        </tr>
      </tbody>
    </table>

    <article v-else class="guide">
      <h2>{{ current.name }}</h2>
      <p class="meta"><span>Вход: {{ current.entry }}</span><span>Фарм: {{ current.farms }}</span><span>Сложность {{ current.effort }}/10</span></p>
      <p class="rate"><strong>Дивайны в час:</strong> {{ current.perHour }}. {{ current.perHourNote }}</p>
      <ol>
        <li v-for="step in current.steps" :key="step">{{ step }}</li>
      </ol>
      <p class="pitfall"><strong>Подвох:</strong> {{ current.pitfall }}</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import strategies from '../data/farm-strategies.json';

const emit = defineEmits<{ back: [] }>();

interface Guide {
  name: string,
  level: string,
  effort: number,
  entry: string,
  farms: string,
  perHour: string,
  perHourNote: string,
  steps: string[],
  pitfall: string,
}

const current = ref<Guide | null>(null);
</script>

<style scoped>
.farm-guides { grid-area: 2 / 2; min-width: 0; min-height: 0; padding: 18px 22px; overflow: auto; color: var(--text); background: var(--well); font-size: 13px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
h1 { margin: 0; font-size: 22px; }
header button, tbody tr { cursor: pointer; }
header button { padding: 8px 12px; border-radius: 9px; background: #2a2226; color: #ffc792; border: 0; font: inherit; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
caption { text-align: left; color: #b9a9a2; padding: 0 0 10px; }
th, td { padding: 10px 8px; border-bottom: 1px solid #3a2f33; text-align: left; vertical-align: top; }
th { color: #9a8b84; font-weight: 600; }
tbody tr:hover, tbody tr:focus-visible { background: #2e2629; outline: none; }
td strong { display: block; }
td small { display: block; color: #9a8b84; margin-top: 2px; }
.effort { font-weight: 700; }
.effort[data-effort="1"], .effort[data-effort="2"] { color: #9fd49a; }
.effort[data-effort="8"], .effort[data-effort="9"] { color: #f09a9a; }
.guide { max-width: 760px; line-height: 1.55; }
.guide h2 { margin: 0 0 8px; font-size: 20px; color: #ffc792; }
.meta { display: flex; flex-wrap: wrap; gap: 6px 16px; color: #b9a9a2; margin: 0 0 10px; }
.rate, .pitfall { margin: 8px 0; }
.guide ol { padding-left: 22px; }
.guide li { margin: 6px 0; }
</style>
