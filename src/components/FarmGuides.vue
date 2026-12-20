<template>
  <section class="farm-guides">
    <header class="hero">
      <div>
        <p class="eyebrow">Патч 1.0 · гайды от нищего к элитному</p>
        <h1>{{ current ? current.name : 'Стратегии фарма' }}</h1>
      </div>
      <button v-if="current" class="ghost" @click="current = null">← Все гайды</button>
      <button v-else class="ghost" @click="emit('back')">← Все предметы</button>
    </header>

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
            <td>{{ guide.entry }}</td>
            <td>
              <div class="meter" :style="{ '--tone': toneFor(guide.effort) }">
                <i v-for="n in 10" :key="n" :class="{ on: n <= guide.effort }"></i>
              </div>
            </td>
            <td><span class="pill" :class="{ none: guide.perHour === 'нет данных' }">{{ guide.perHour }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <article v-else class="guide" :style="{ '--tone': toneFor(current.effort) }">
      <div class="facts">
        <div><span>Вход</span>{{ current.entry }}</div>
        <div><span>Фарм</span>{{ current.farms }}</div>
        <div><span>Дивайны в час</span><b :class="{ none: current.perHour === 'нет данных' }">{{ current.perHour }}</b></div>
        <div class="difficulty"><span>Сложность {{ current.effort }}/10</span>
          <div class="meter" :style="{ '--tone': toneFor(current.effort) }"><i v-for="n in 10" :key="n" :class="{ on: n <= current.effort }"></i></div>
        </div>
      </div>
      <p class="rate-note">{{ current.perHourNote }}</p>

      <div class="duo">
        <div class="pros"><strong>+ Плюсы</strong><ul><li v-for="line in current.pros" :key="line">{{ line }}</li></ul></div>
        <div class="cons"><strong>− Минусы</strong><ul><li v-for="line in current.cons" :key="line">{{ line }}</li></ul></div>
      </div>
      <div class="duo">
        <div class="fits"><strong>✓ Кому подходит</strong><ul><li v-for="line in current.fits" :key="line">{{ line }}</li></ul></div>
        <div class="skip"><strong>✕ Кому не стоит</strong><ul><li v-for="line in current.skip" :key="line">{{ line }}</li></ul></div>
      </div>
      <div class="costs"><strong>Цены по снимку рынка (18.12.2026)</strong><ul><li v-for="line in current.costs" :key="line">{{ line }}</li></ul></div>

      <ol class="steps">
        <li v-for="(step, index) in current.steps" :key="index">
          <span class="step-no">{{ index + 1 }}</span>
          <p>
            <template v-for="(part, partIndex) in segments(step)" :key="partIndex">
              <button v-if="part.item && known.has(part.item)" class="item-chip" :title="'Открыть «' + part.item + '» в каталоге'" @click="emit('open', part.item)">
                <img v-if="spriteFor(part.item)" :src="spriteFor(part.item)" alt="" draggable="false">{{ part.item }}
              </button>
              <span v-else-if="part.item" class="item-plain">{{ part.item }}</span>
              <template v-else>{{ part.text }}</template>
            </template>
          </p>
        </li>
      </ol>

      <div class="pitfall"><strong>⚠ Подвох</strong><p>{{ current.pitfall }}</p></div>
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

const props = defineProps<{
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

// Steps mark item names as [[Item]]; known items become clickable chips.
function segments(step: string): { text?: string, item?: string }[] {
  return step.split(/\[\[(.+?)\]\]/u).map((text, index) => index % 2 ? { item: text } : { text }).filter((part) => part.item || part.text);
}

function toneFor(effort: number): string {
  return effort <= 3 ? '#8fd18a' : effort <= 6 ? '#f1c27d' : '#f08a8a';
}
</script>

<style scoped>
.farm-guides { grid-area: 2 / 2; min-width: 0; min-height: 0; overflow: auto; padding: 22px 26px 40px; color: var(--text); background: radial-gradient(1200px 400px at 10% -10%, #2b2140 0%, transparent 60%), var(--well); font-size: 14px; }
.hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding: 22px 24px; margin-bottom: 18px; border-radius: 16px; background: linear-gradient(120deg, #3b2a55 0%, #5a3a2a 55%, #6b4a1e 100%); box-shadow: 0 10px 30px #0006; border-bottom: 3px solid var(--tone, #ffb86b); }
.eyebrow { margin: 0 0 4px; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #ffd9a8; opacity: .85; }
h1 { margin: 0; font-size: 26px; color: #fff4e6; }
.ghost { padding: 9px 14px; border-radius: 10px; border: 1px solid #ffffff22; background: #0003; color: #ffe0b9; font: inherit; cursor: pointer; white-space: nowrap; }
.ghost:hover { background: #0006; }
.lede { margin: 0 0 12px; color: #c9bcb6; }
table { width: 100%; border-collapse: separate; border-spacing: 0 6px; }
th { text-align: left; color: #9a8b84; font-weight: 600; padding: 4px 10px; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; }
td { padding: 12px 10px; background: #1d1a2e; vertical-align: middle; }
td:first-child { border-radius: 10px 0 0 10px; }
td:last-child { border-radius: 0 10px 10px 0; }
tbody tr { cursor: pointer; transition: transform .12s, box-shadow .12s; }
td:first-child { box-shadow: inset 5px 0 0 var(--tone); }
tbody tr:hover, tbody tr:focus-visible { outline: none; transform: translateX(3px); }
tbody tr:hover td, tbody tr:focus-visible td { background: #252039; }
td strong { display: block; color: #fff0dc; font-size: 15px; }
td small { display: block; color: #a99aa0; margin-top: 2px; }
.rank { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, #ffb86b, #d9653b); color: #2a140a; font-weight: 800; }
.meter { display: flex; gap: 3px; }
.meter i { width: 12px; height: 8px; border-radius: 3px; background: #ffffff14; }
.meter i.on { background: var(--tone); box-shadow: 0 0 6px color-mix(in srgb, var(--tone) 50%, transparent); }
.pill { display: inline-block; padding: 5px 10px; border-radius: 999px; background: #3a2d55; color: #e8dcff; font-weight: 600; font-size: 13px; }
.pill.none { background: #ffffff10; color: #8e8594; font-weight: 400; }
.guide { max-width: 860px; }
.facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-bottom: 12px; }
.facts > div { padding: 12px 14px; border-radius: 12px; background: #1d1a2e; border: 1px solid #ffffff10; line-height: 1.4; }
.facts span { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #a99aa0; margin-bottom: 4px; }
.facts b { font-size: 20px; color: var(--tone); text-shadow: 0 0 12px color-mix(in srgb, var(--tone) 40%, transparent); }
.facts b.none { font-size: 14px; color: #8e8594; font-weight: 400; }
.difficulty .meter { margin-top: 6px; }
.rate-note { color: #b9abb0; font-style: italic; margin: 6px 2px 18px; }
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; counter-reset: none; }
.steps li { display: grid; grid-template-columns: 36px 1fr; gap: 12px; align-items: start; padding: 14px 16px; border-radius: 12px; background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 14%, #1d1a2e), #1d1a2e 60%); border: 1px solid color-mix(in srgb, var(--tone) 25%, transparent); }
.steps p { margin: 0; line-height: 1.75; }
.step-no { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, var(--tone), #c44fb0); color: #1a0f14; font-weight: 800; box-shadow: 0 0 14px color-mix(in srgb, var(--tone) 45%, transparent); }
.item-chip { display: inline-flex; align-items: center; gap: 6px; margin: 1px 2px; padding: 2px 10px 2px 4px; border-radius: 999px; border: 1px solid #ffb86b66; background: #3a2a1c; color: #ffe0b9; font: inherit; cursor: pointer; }
.item-chip img { width: 22px; height: 22px; object-fit: contain; }
.item-chip:hover { background: #5a3d22; border-color: #ffb86b; }
.item-plain { display: inline; color: #ffe0b9; font-weight: 600; }
.pitfall { margin-top: 16px; padding: 14px 16px; border-radius: 12px; background: linear-gradient(90deg, #4a1f26, #2a1a22); border-left: 4px solid #f08a8a; }
.pitfall strong { color: #ffb4b4; }
.pitfall p { margin: 6px 0 0; }
.duo { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.duo > div, .costs, .more { padding: 12px 14px; border-radius: 12px; background: #1d1a2e; border: 1px solid #ffffff10; }
.duo ul, .costs ul, .more ul { margin: 6px 0 0; padding-left: 18px; line-height: 1.5; }
.pros strong { color: #8fd18a; } .cons strong { color: #f08a8a; } .fits strong { color: #8fd18a; } .skip strong { color: #f08a8a; }
.costs { margin-top: 12px; } .costs strong { color: #ffd27a; }
.more { margin-top: 12px; } .more strong { color: #c9bcf7; } .more small { color: #8e8594; }
.more a { color: #ffb86b; }
</style>
