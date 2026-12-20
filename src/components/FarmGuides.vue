<template>
  <section class="farm-guides">
    <GuideHeader v-if="!current" title="Стратегии фарма" tone="#ffb86b" back-label="← Все предметы" @back="emit('back')">
      <template #eyebrow>Патч 1.0 · гайды от нищего к элитному</template>
    </GuideHeader>
    <GuideHeader v-else :title="current.name" :tone="toneFor(current.effort)" back-label="← Все гайды" @back="current = null">
      <template #eyebrow>Стратегия фарма · патч 1.0</template>
    </GuideHeader>

    <div v-if="!current" class="table-wrap">
      <p class="lede">Гайды от самого дешёвого входа к самому сложному. Цифры — оценки игроков, не проверены.</p>
      <table>
        <thead>
          <tr><th>#</th><th>Гайд</th><th>Вход</th><th>Сложность</th><th>Дивайны в час</th></tr>
        </thead>
        <tbody>
          <tr v-for="(guide, index) in strategies" :key="guide.name" tabindex="0" :style="{ '--tone': toneFor(guide.effort) }" @click="current = guide" @keydown.enter="current = guide">
            <td><span class="rank">{{ index + 1 }}</span></td>
            <td><strong>{{ guide.name }}</strong><small>{{ guide.level }}</small></td>
            <td><ItemText :text="guide.entry" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" /></td>
            <td><Meter :effort="guide.effort" /></td>
            <td><span class="pill" :class="{ none: guide.perHour === 'нет данных' }">{{ guide.perHour }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <article v-else class="guide" :style="{ '--tone': toneFor(current.effort) }">
      <GuideFacts
        :facts="[
          { label: 'Вход', value: current.entry, items: true },
          { label: 'Фарм', value: current.farms, items: true },
          { label: 'Дивайны в час', value: current.perHour },
        ]"
        :effort="current.effort" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)"
      />
      <p class="rate-note">{{ current.perHourNote }}</p>

      <div class="duo">
        <ListCard title="+ Плюсы" variant="good" :items="current.pros" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />
        <ListCard title="− Минусы" variant="bad" :items="current.cons" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />
      </div>
      <div class="duo">
        <ListCard title="✓ Кому подходит" variant="good" :items="current.fits" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />
        <ListCard title="✕ Кому не стоит" variant="bad" :items="current.skip" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />
      </div>
      <div class="costs">
        <ListCard title="Смета по снимку рынка (18.12.2026)" variant="neutral" :items="current.costs" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />
      </div>

      <h2 class="steps-title">Пошагово</h2>
      <ol class="steps">
        <StepCard v-for="(step, index) in current.steps" :key="index" :number="index + 1" :text="step" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />
      </ol>

      <Callout title="⚠ Подвох" :text="current.pitfall" variant="warn" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" />

      <div v-if="current.more.length" class="more"><strong>Где ещё смотреть</strong>
        <ul><li v-for="link in current.more" :key="link.url"><a :href="link.url" target="_blank" rel="noopener">{{ link.title }}</a></li></ul>
        <small>Видео и заявленные цифры не проверены.</small>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import strategies from '../data/farm-strategies.json';
import Callout from './guide/Callout.vue';
import GuideFacts from './guide/GuideFacts.vue';
import GuideHeader from './guide/GuideHeader.vue';
import ItemText from './guide/ItemText.vue';
import ListCard from './guide/ListCard.vue';
import Meter from './guide/Meter.vue';
import StepCard from './guide/StepCard.vue';

defineProps<{
  known: Set<string>,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ back: [], open: [name: string] }>();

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
  pros: string[],
  cons: string[],
  fits: string[],
  skip: string[],
  costs: string[],
  more: { title: string, url: string }[],
}

const current = ref<Guide | null>(null);

function toneFor(effort: number): string {
  return effort <= 3 ? '#8fd18a' : effort <= 6 ? '#f1c27d' : '#f08a8a';
}

</script>

<style scoped>
.farm-guides { grid-area: 2 / 2; min-width: 0; min-height: 0; overflow: auto; padding: 22px 26px 40px; color: var(--text); background: radial-gradient(1200px 400px at 10% -10%, #2b2140 0%, transparent 60%), var(--well); font-size: 14px; }
.lede { margin: 0 0 12px; color: #c9bcb6; }
table { width: 100%; border-collapse: separate; border-spacing: 0 6px; }
th { text-align: left; color: #9a8b84; font-weight: 600; padding: 4px 10px; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; }
td { padding: 12px 10px; background: #1d1a2e; vertical-align: middle; }
td:first-child { border-radius: 10px 0 0 10px; box-shadow: inset 5px 0 0 var(--tone); }
td:last-child { border-radius: 0 10px 10px 0; }
tbody tr { cursor: pointer; transition: transform .12s; }
tbody tr:hover, tbody tr:focus-visible { outline: none; transform: translateX(3px); }
tbody tr:hover td, tbody tr:focus-visible td { background: #252039; }
td strong { display: block; color: #fff0dc; font-size: 15px; }
td small { display: block; color: #a99aa0; margin-top: 2px; }
.rank { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, #ffb86b, #d9653b); color: #2a140a; font-weight: 800; }
.pill { display: inline-block; padding: 5px 10px; border-radius: 999px; background: #3a2d55; color: #e8dcff; font-weight: 600; font-size: 13px; }
.pill.none { background: #ffffff10; color: #8e8594; font-weight: 400; }
.guide { max-width: 860px; }
.rate-note { color: #b9abb0; font-style: italic; margin: 6px 2px 18px; }
.duo { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.costs { margin-top: 12px; }
.steps-title { margin: 22px 0 10px; font-size: 16px; color: var(--tone); }
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.more { margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: #1d1a2e; border: 1px solid #ffffff10; }
.more strong { color: #c9bcf7; } .more small { color: #8e8594; } .more ul { margin: 6px 0 0; padding-left: 18px; }
.more a { color: #ffb86b; }
</style>
