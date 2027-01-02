<template>
  <section ref="scroller" class="secrets page-body" aria-labelledby="secrets-title" @scroll.passive="trackScroll">
    <header class="page-head"><h1 id="secrets-title">{{ news ? t('Сплетни', 'Gossip') : t('Секреты PoE', 'PoE secrets') }}</h1>
      <button type="button" class="back" @click="emit('back')">← {{ t('Все предметы', 'All items') }}</button>
    </header>
    <div class="intro">
      <div><h2>{{ news ? t('Расследования и зацепки', 'Investigations and leads') : t('Охота за скрытыми уникалками', 'Hunting hidden uniques') }}</h2>
        <p>{{ news ? t('Официальные сообщения и непроверенные версии. Здесь нет рецептов, которые стоит повторять без доказательств.', 'Official updates and unverified theories. These are not recipes to attempt without evidence.') : t('Четыре предмета можно получить своим персонажем. Также здесь есть подтверждённая сюжетная находка.', 'Four items can be obtained on your character. There is also a confirmed story encounter.') }}</p>
      </div>
      <a :href="videoUrl" target="_blank" rel="noopener noreferrer"><PlayCircle :size="18" aria-hidden="true" />{{ t('Исходный ролик', 'Source video') }}<ExternalLink :size="13" aria-hidden="true" /></a>
    </div>
    <div class="secret-layout">
      <SecretNavigation ref="navigation" :groups="groups" :active="active" :collected="book.collected" @jump="jump" />
      <div class="secret-content">
    <section v-for="group in groups" :key="group.id" :aria-labelledby="'secrets-' + group.id">
      <div class="group-title"><h2 :id="'secrets-' + group.id">{{ group.title }}</h2>
        <span v-if="group.id === 'routes'" aria-live="polite">{{ t('В коллекции', 'Collected') }} {{ book.collected.length }} / {{ collectible.length }}</span>
      </div>
      <details v-for="(entry, index) in group.entries" :key="entry.id" :id="'secret-' + entry.id" :open="selected === entry.id || (!selected && index === 0 && (group.id === 'routes' || news))" class="entry" :data-secret="entry.id">
        <summary>
          <span class="art" aria-hidden="true"><img v-if="entry.art" :src="base + 'unique-icons/' + entry.art" alt="" loading="lazy" draggable="false"><ScrollText v-else-if="entry.type === 'note'" :size="24" /><Search v-else :size="24" /></span>
          <span class="title"><strong>{{ entry.name }}</strong><small v-if="!english && entry.ruName">{{ entry.ruName }}</small></span>
          <Check v-if="book.collected.includes(entry.id)" class="done" :size="18" :aria-label="t('В коллекции', 'Collected')" />
          <ChevronDown class="chevron" :size="18" aria-hidden="true" />
        </summary>
        <div class="body">
          <p v-if="news" class="news-status">{{ entry.id === 'echo-of-kalandra' ? t('Официально отключено · способ не подтверждён', 'Officially disabled · method unverified') : entry.id === 'gatecrasher-research' ? t('Разобрано патчем 1.0.1', 'Resolved by patch 1.0.1') : t('Неподтверждённые зацепки', 'Unverified leads') }} · <time v-if="entry.checked" :datetime="entry.checked">{{ t('Проверено', 'Checked') }} {{ entry.checked }}</time></p>
          <div v-if="ingredients[entry.id]" class="ingredient-block">
            <h3>{{ entry.id === 'runeseekers-call' ? t('Руна по этапам', 'Rune stages') : t('Предметы для обмена', 'Exchange items') }}</h3>
            <ul class="ingredients"><li v-for="part in ingredients[entry.id]" :key="part"><button type="button" class="ingredient" aria-haspopup="dialog" @click="annotation?.open(part)"><img :src="base + 'unique-icons/' + annotations[part]?.art" alt="" loading="lazy" draggable="false"><span><strong>{{ part }}</strong><small v-if="!english">{{ annotations[part]?.ru }}</small><small>{{ annotations[part] && local(annotations[part].kind) }}</small><span class="ingredient-description">{{ annotations[part] && local(annotations[part].description) }}</span></span><Info :size="15" class="ingredient-info" aria-hidden="true" /></button></li></ul>
          </div>
          <div v-if="annotations[entry.name]?.art" class="reward-info"><button type="button" aria-haspopup="dialog" @click="annotation?.open(entry.name)"><Info :size="17" />{{ t('Подробнее о предмете', 'Item details') }} · {{ entry.name }}</button></div>
          <p class="summary"><SecretPhrase :text="local(entry.summary)" @explain="annotation?.open($event)" /></p>
          <component :is="entry.type === 'route' ? 'ol' : 'ul'" v-if="entry.steps.length" :class="entry.type === 'route' ? 'steps' : 'notes'">
            <li v-for="(step, i) in entry.steps" :key="i"><SecretPhrase :text="local(step)" @explain="annotation?.open($event)" /></li>
          </component>
          <p v-if="entry.caution" class="caution"><Lightbulb :size="17" aria-hidden="true" /><span><SecretPhrase :text="local(entry.caution)" @explain="annotation?.open($event)" /></span></p>
          <div class="references">
            <a v-if="entry.seconds !== undefined" :href="chapterUrl(entry.seconds)" target="_blank" rel="noopener noreferrer"><PlayCircle :size="15" aria-hidden="true" />{{ t('В ролике', 'In the video') }} {{ timestamp(entry.seconds) }}</a>
            <a v-for="source in entry.sources" :key="source.url" :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }}<ExternalLink :size="13" aria-hidden="true" /></a>
            <a :href="viewHref(viewPath(news ? 'Сплетни' : 'Секреты PoE', entry.id))"><LinkIcon :size="14" aria-hidden="true" />{{ t('Ссылка на карточку', 'Card permalink') }}</a>
          </div>
          <label v-if="entry.type === 'route'" class="mark"><input type="checkbox" :checked="book.collected.includes(entry.id)" @change="book.toggle(entry.id)">{{ t('Есть в моей коллекции', 'In my collection') }}</label>
        </div>
      </details>
    </section>
    <SecretAnnotation ref="annotation" />
    <footer class="outro">
      <div><h2>{{ t('Если нашёл неизвестный предмет', 'When an unfamiliar item drops') }}</h2>
        <p>{{ t('Не продавай сразу: сначала прочти описание и квестовый текст. Именно такие подсказки привели игроков к кольцу и жезлу. Запиши локацию и условия, прежде чем тратить редкий предмет на догадку.', 'Before selling, read the description and quest text. Clues like these led players to the ring and the wand. Note the location and conditions before spending a rare item on a guess.') }}</p>
      </div>
      <a :href="chapterUrl(325)" target="_blank" rel="noopener noreferrer"><PlayCircle :size="16" aria-hidden="true" />{{ t('Итог ролика', 'Video conclusion') }} 5:25</a>
    </footer>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Phrase } from './secrets.ts';

import { Check, ChevronDown, ExternalLink, Info, Lightbulb, Link as LinkIcon, PlayCircle, ScrollText, Search } from 'lucide-vue-next';
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { viewHref, viewPath } from '#shared/catalog/catalog-route.ts';
import { english } from '#i18n/locale.ts';
import { annotations } from './annotations.ts';
import { useSecretCollection } from './collection-store.ts';
import { chapterUrl, collectible, secrets, timestamp, videoUrl } from './secrets.ts';

import SecretAnnotation from './SecretAnnotation.vue';
import SecretPhrase from './SecretPhrase.vue';
import SecretNavigation from './SecretNavigation.vue';

const props = defineProps<{ selected: string, news?: boolean }>();
const annotation = useTemplateRef('annotation');
const navigation = useTemplateRef('navigation');
const scroller = useTemplateRef<HTMLElement>('scroller');
const active = ref('');
let frame = 0;
let jumpTimer = 0;
let jumping = false;
const emit = defineEmits<{ back: [] }>();
const base = import.meta.env.BASE_URL;
const book = useSecretCollection();
const t = (ru: string, en: string) => english ? en : ru;
const local = (phrase: Phrase) => t(phrase.ru, phrase.en);
const ingredients: Record<string, string[]> = {
  'the-taming': ["Berek's Grip", "Berek's Pass", "Berek's Respite"],
  'hinekoras-will': ["Hinekora's Sight"],
  makoto: ['Hiltless'],
  'runeseekers-call': ['Depleted Mana Rune', 'Infused Mana Rune'],
};
const groups = props.news
  ? [{ id: 'leads', title: t('Расследования и зацепки', 'Investigations and leads'), short: t('Расследования и зацепки', 'Investigations and leads'), entries: secrets.filter(entry => entry.type !== 'route' && entry.id !== 'prospero') }]
  : [
    { id: 'routes', title: t('Можно повторить', 'Routes to try'), short: t('Можно повторить', 'Routes to try'), entries: collectible },
    { id: 'stories', title: t('Сюжетные истории', 'Story encounters'), short: t('Сюжетные истории', 'Story encounters'), entries: secrets.filter(entry => entry.id === 'prospero') },
  ];
active.value = groups[0]?.entries[0]?.id ?? '';

function trackScroll(): void {
  if (frame || jumping)
    return;

  frame = requestAnimationFrame(() => {
    frame = 0;
    const scroll = scroller.value;
    if (scroll === null || scroll === undefined)
      return;

    const edge = scroll.getBoundingClientRect().top + (navigation.value?.offset() ?? 10) + 32;
    const cards = [...scroll.querySelectorAll<HTMLElement>('[data-secret]')];
    const atEnd = scroll.scrollTop > 0 && scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop < 2;
    const current = atEnd ? cards.at(-1) : (cards.findLast(card => card.getBoundingClientRect().top <= edge) ?? cards[0]);
    if (current?.dataset.secret)
      active.value = current.dataset.secret;
  });
}

async function goTo(id: string, smooth: boolean): Promise<void> {
  const scroll = scroller.value;
  const card = scroll?.querySelector<HTMLDetailsElement>('#secret-' + id);
  if (!scroll || !card)
    return;

  card.open = true;
  active.value = id;
  await nextTick();
  const offset = navigation.value?.offset() ?? 10;
  jumping = true;
  window.clearTimeout(jumpTimer);
  scroll.scrollTo({
    top: scroll.scrollTop + card.getBoundingClientRect().top - scroll.getBoundingClientRect().top - offset,
    behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
  });
  jumpTimer = window.setTimeout(() => {
    jumping = false;
    trackScroll();
  }, smooth ? 700 : 0);
}

function jump(id: string): void {
  void goTo(id, true);
}

function reveal(): void {
  if (secrets.some(entry => entry.id === props.selected))
    void goTo(props.selected, false);
}

onMounted(() => { reveal();
  trackScroll();
});
watch(() => props.selected, reveal);
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.clearTimeout(jumpTimer);
});
</script>

<style scoped>
.secrets { grid-area: 2 / 2; min-height: 0; min-width: 0; overflow-y: auto; overflow-wrap: anywhere; container: secrets / inline-size; background: var(--well); }
.secrets > * { width: 100%; max-width: 1260px; margin-inline: auto; box-sizing: border-box; }
.secret-layout { display: grid; grid-template-columns: minmax(0, 1fr) 228px; grid-template-areas: "content navigation"; gap: 20px; align-items: start; }
.secret-content { grid-area: content; min-width: 0; padding-bottom: 24vh; }
@container secrets (max-width: 850px) { .secret-layout { grid-template-columns: minmax(0, 1fr); grid-template-areas: "navigation" "content"; gap: 0; } }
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
.ingredient-block h3 { margin: 3px 0 8px; font-size: 13px; color: var(--muted); }
.ingredients { list-style: none; margin: 0 0 12px; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 235px), 1fr)); gap: 7px; }
.ingredient { height: 100%; padding: 8px; display: flex; gap: 10px; align-items: center; width: 100%; min-height: 70px; border: 1px solid var(--stroke); border-radius: 9px; text-align: left; background: var(--well); color: var(--gold); cursor: pointer; }
.ingredient:hover { border-color: var(--accent); }
.ingredient img { width: 48px; height: 48px; object-fit: contain; flex: none; }
.ingredient span { display: grid; min-width: 0; }
.ingredient-description { font-size: 12px; color: inherit; line-height: 1.4; margin-top: 4px; }
.ingredient-info { flex: none; margin-left: auto; color: var(--accent); }
.ingredient small { font-size: 12px; color: var(--muted); font-weight: normal; }
.reward-info button { min-height: 44px; display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font: inherit; background: none; padding: 0; border: 0; cursor: pointer; }
.reward-info button:hover { text-decoration: underline; }
.news-status { color: var(--gold); font-size: 13px; border-left: 2px solid var(--gold); padding-left: 8px; margin: 2px 0 12px; }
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
