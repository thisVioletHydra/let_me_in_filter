<template>
  <section class="secrets page-body" aria-labelledby="secrets-title">
    <header class="page-head"><h1 id="secrets-title">{{ t('Секреты PoE', 'PoE secrets') }}</h1>
      <button type="button" class="back" @click="emit('back')">← {{ t('Все предметы', 'All items') }}</button>
    </header>
    <div class="intro">
      <div><h2>{{ t('Охота за скрытыми уникалками', 'Hunting hidden uniques') }}</h2>
        <p>{{ t('Четыре предмета можно получить своим персонажем. Ниже отдельно собраны истории и загадки, для которых рабочего рецепта нет.', 'Four items you can obtain on your character. Stories and mysteries without a working recipe are kept separate below.') }}</p>
      </div>
      <a :href="videoUrl" target="_blank" rel="noopener noreferrer"><PlayCircle :size="18" aria-hidden="true" />{{ t('Исходный ролик', 'Source video') }}<ExternalLink :size="13" aria-hidden="true" /></a>
    </div>
    <section v-for="group in groups" :key="group.id" :aria-labelledby="'secrets-' + group.id">
      <div class="group-title"><h2 :id="'secrets-' + group.id">{{ group.title }}</h2>
        <span v-if="group.id === 'routes'" aria-live="polite">{{ t('В коллекции', 'Collected') }} {{ book.collected.length }} / {{ collectible.length }}</span>
      </div>
      <details v-for="(entry, index) in group.entries" :key="entry.id" :id="'secret-' + entry.id" :open="selected === entry.id || (!selected && group.id === 'routes' && index === 0)" class="entry" :data-secret="entry.id">
        <summary>
          <span class="art" aria-hidden="true"><img v-if="entry.art" :src="base + 'unique-icons/' + entry.art" alt="" loading="lazy" draggable="false"><ScrollText v-else-if="entry.type === 'note'" :size="24" /><Search v-else :size="24" /></span>
          <span class="title"><strong>{{ entry.name }}</strong><small v-if="!english && entry.ruName">{{ entry.ruName }}</small></span>
          <Check v-if="book.collected.includes(entry.id)" class="done" :size="18" :aria-label="t('В коллекции', 'Collected')" />
          <ChevronDown class="chevron" :size="18" aria-hidden="true" />
        </summary>
        <div class="body">
          <ul v-if="ingredients[entry.id]" class="ingredients" :aria-label="t('Что взять с собой', 'What to bring')"><li v-for="part in ingredients[entry.id]" :key="part.name"><img :src="base + 'unique-icons/' + part.art" alt="" loading="lazy" draggable="false"><span>{{ part.name }}</span></li></ul>
          <p class="summary">{{ local(entry.summary) }}</p>
          <component :is="entry.type === 'route' ? 'ol' : 'ul'" v-if="entry.steps.length" :class="entry.type === 'route' ? 'steps' : 'notes'">
            <li v-for="(step, i) in entry.steps" :key="i">{{ local(step) }}</li>
          </component>
          <p v-if="entry.caution" class="caution"><Lightbulb :size="17" aria-hidden="true" /><span>{{ local(entry.caution) }}</span></p>
          <div class="references">
            <a :href="chapterUrl(entry.seconds)" target="_blank" rel="noopener noreferrer"><PlayCircle :size="15" aria-hidden="true" />{{ t('В ролике', 'In the video') }} {{ timestamp(entry.seconds) }}</a>
            <a v-for="source in entry.sources" :key="source.url" :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }}<ExternalLink :size="13" aria-hidden="true" /></a>
            <a :href="viewHref(viewPath('Секреты PoE', entry.id))"><LinkIcon :size="14" aria-hidden="true" />{{ t('Ссылка на карточку', 'Card permalink') }}</a>
          </div>
          <label v-if="entry.type === 'route'" class="mark"><input type="checkbox" :checked="book.collected.includes(entry.id)" @change="book.toggle(entry.id)">{{ t('Есть в моей коллекции', 'In my collection') }}</label>
        </div>
      </details>
    </section>
    <footer class="outro">
      <div><h2>{{ t('Если нашёл неизвестный предмет', 'When an unfamiliar item drops') }}</h2>
        <p>{{ t('Не продавай сразу: сначала прочти описание и квестовый текст. Именно такие подсказки привели игроков к кольцу и жезлу. Запиши локацию и условия, прежде чем тратить редкий предмет на догадку.', 'Before selling, read the description and quest text. Clues like these led players to the ring and the wand. Note the location and conditions before spending a rare item on a guess.') }}</p>
      </div>
      <a :href="chapterUrl(325)" target="_blank" rel="noopener noreferrer"><PlayCircle :size="16" aria-hidden="true" />{{ t('Итог ролика', 'Video conclusion') }} 5:25</a>
    </footer>
  </section>
</template>

<script setup lang="ts">
import type { Phrase } from './secrets.ts';

import { Check, ChevronDown, ExternalLink, Lightbulb, Link as LinkIcon, PlayCircle, ScrollText, Search } from 'lucide-vue-next';
import { nextTick, onMounted, watch } from 'vue';
import { viewHref, viewPath } from '#shared/catalog/catalog-route.ts';
import { english } from '#i18n/locale.ts';
import { useSecretCollection } from './collection-store.ts';
import { chapterUrl, collectible, secrets, timestamp, videoUrl } from './secrets.ts';

const props = defineProps<{ selected: string }>();
const emit = defineEmits<{ back: [] }>();
const base = import.meta.env.BASE_URL;
const book = useSecretCollection();
const t = (ru: string, en: string) => english ? en : ru;
const local = (phrase: Phrase) => t(phrase.ru, phrase.en);
const ingredients: Record<string, { name: string, art: string }[]> = {
  'the-taming': ['Grip', 'Pass', 'Respite'].map(kind => ({ name: "Berek's " + kind, art: '2DItems_Rings_Uniques_Bereks' + kind + '.webp' })),
  'hinekoras-will': [{ name: "Hinekora's Sight", art: '2DItems_Amulets_Uniques_HinekorasSight.webp' }],
  makoto: [{ name: 'Hiltless', art: '2DItems_Weapons_TwoHandWeapons_TwoHandSwords_Unique_Hiltless.webp' }],
};
const groups = [
  { id: 'routes', title: t('Можно повторить', 'Routes to try'), entries: collectible },
  { id: 'leads', title: t('Истории и нерешённые загадки', 'Stories and unresolved mysteries'), entries: secrets.filter(entry => entry.type !== 'route') },
];

async function reveal(): Promise<void> {
  if (!secrets.some(entry => entry.id === props.selected))
    return;

  await nextTick();
  document.getElementById('secret-' + props.selected)?.scrollIntoView({ block: 'start' });
}

onMounted(reveal);
watch(() => props.selected, reveal);
</script>

<style scoped>
.secrets { grid-area: 2 / 2; min-height: 0; min-width: 0; overflow-y: auto; overflow-wrap: anywhere; background: var(--well); }
.secrets > * { width: 100%; max-width: 960px; margin-inline: auto; box-sizing: border-box; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.page-head .back { min-height: 44px; padding: 0 7px; border: none; background: none; color: var(--accent); font: inherit; font-size: 13px; cursor: pointer; }
.page-head .back:hover { text-decoration: underline; }
.intro { display: flex; align-items: start; justify-content: space-between; gap: 20px; margin-block: 14px 28px; border-left: 3px solid var(--accent); padding: 12px 16px; background: var(--panel); border-radius: 0 12px 12px 0; }
.intro h2, .group-title h2 { margin: 0; font-size: 18px; line-height: 1.4; }
.intro p { margin: 5px 0 0; max-width: 65ch; line-height: 1.55; }
.outro { margin-block: 25px; }
.outro h2 { font-size: 16px; }
.outro p { max-width: 72ch; line-height: 1.6; }
.intro a, .outro a, .references a { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: fit-content; color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.intro a { flex: none; min-height: 36px; }
.group-title { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin: 22px 0 12px; }
.group-title span, .title small { color: var(--muted); font-size: 13px; }
.entry { border: 1px solid var(--stroke); border-radius: 12px; background: var(--panel); margin: 8px 0; overflow: clip; }
.entry[open] { border-color: var(--panel-raised); }
.entry summary { cursor: pointer; display: flex; gap: 13px; align-items: center; padding: 12px 16px; list-style: none; }
.entry summary::-webkit-details-marker { display: none; }
.entry summary:hover { background: var(--panel-raised); }
.entry summary:focus-visible, .entry a:focus-visible, .intro a:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.art { display: grid; place-items: center; flex: 0 0 48px; height: 48px; border-radius: 9px; background: var(--well); color: var(--accent); }
.art img { width: 41px; height: 41px; object-fit: contain; }
.title { display: grid; gap: 2px; min-width: 0; flex: 1; }
.title strong { font-size: 17px; line-height: 1.3; overflow-wrap: anywhere; color: var(--gold); }
.chevron { flex: none; color: var(--accent); }
.entry[open] .chevron { transform: rotate(180deg); }
.done { color: var(--gain); flex: none; }
.body { padding: 0 20px 16px; line-height: 1.55; }
.ingredients { display: flex; flex-wrap: wrap; list-style: none; margin: 0 0 12px; padding: 0; gap: 6px 14px; }
.ingredients li { display: inline-flex; align-items: center; gap: 6px; color: var(--gold); font-size: 13px; }
.ingredients img { width: 25px; height: 25px; object-fit: contain; }
.summary { margin: 2px 0 12px; }
.steps, .notes { padding-left: 1.45rem; margin: 12px 0; }
.steps li, .notes li { padding-left: .25rem; margin: 5px 0; }
.steps li::marker { color: var(--accent); font-weight: 700; }
.caution { margin: 12px 0; display: flex; gap: 8px; align-items: start; padding: 9px 12px; background: var(--well); border-radius: 8px; }
.caution svg { flex: none; margin-top: 3px; color: var(--gold); }
.references { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 16px; }
.references a { min-height: 34px; font-size: 13px; }
.mark { border-top: 1px solid var(--stroke); padding-top: 10px; margin-top: 8px; width: fit-content; display: flex; gap: 9px; align-items: center; min-height: 36px; cursor: pointer; }
.mark input { accent-color: var(--accent-solid); width: 17px; height: 17px; }
@media (max-width: 800px) { .secrets { grid-area: 2 / 1; } }
@media (max-width: 600px) {
  .intro { display: grid; gap: 2px; margin-block: 12px 20px; }
  .group-title { flex-wrap: wrap; gap: 3px 10px; }
  .entry summary { padding: 10px 12px; gap: 10px; }
  .body { padding: 0 13px 12px; }
  .references a { min-height: 44px; }
  .mark { min-height: 44px; }
}
</style>
