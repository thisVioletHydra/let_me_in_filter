<template>
  <section class="gazette page-body" aria-labelledby="news-title">
    <header class="gazette-toolbar page-head">
      <h1 id="news-title">{{ t('Сплетни', 'Gossip') }}</h1>
      <button type="button" class="leave" @click="emit('back')">{{ t('← Все предметы', '← All items') }}</button>
    </header>
    <div class="gazette-paper" :style="{ '--paper-art': 'url(' + base + 'farm-guides/gazette-paper.webp)', '--masthead-art': 'url(' + base + 'farm-guides/gazette-chronicle.webp)' }">
      <header class="masthead">
        <div class="edition"><span>{{ t('Хроника изгнанников', 'Chronicle of exiles') }}</span><span>{{ t('Печатный лист', 'News sheet') }}</span></div>
        <div class="masthead-title">
          <p>{{ t('Новости с улиц', 'News from the streets') }}</p>
          <h2>{{ t('Вестник Рэкласта', 'Wraeclast Gazette') }}</h2>
          <p class="masthead-sub">{{ t('Расследования · зацепки · официальные вести', 'Investigations · leads · official dispatches') }}</p>
        </div>
        <figure class="living-plate" aria-hidden="true">
          <img :src="base + 'farm-guides/gazette-chronicle.webp'" alt="" draggable="false">
          <span class="plate-mist"></span><span class="plate-grain"></span>
          <figcaption>{{ t('Ожившая гравюра · улицы Рэкласта', 'Living engraving · streets of Wraeclast') }}</figcaption>
        </figure>
        <p class="strap">{{ t('Отделяем слухи от фактов. Читай заметки, сверяй источники.', 'Separate rumours from facts. Read the dispatches and check their sources.') }}</p>
      </header>
      <div class="edition-controls">
        <div class="paging">
          <button type="button" :aria-label="t('Предыдущая статья', 'Previous article')" :disabled="current === 0" @click="turn(current - 1)"><ChevronLeft :size="22" aria-hidden="true" /></button>
          <span role="status" class="page-count">{{ t('Страница', 'Page') }} <b>{{ current + 1 }}</b> / {{ news.length }}</span>
          <button type="button" :aria-label="t('Следующая статья', 'Next article')" :disabled="current === news.length - 1" @click="turn(current + 1)"><ChevronRight :size="22" aria-hidden="true" /></button>
        </div>
        <label class="edition-select"><span>{{ t('К статье', 'Jump to article') }}</span><select :value="current" @change="choose"><option v-for="(entry, index) in news" :key="entry.id" :value="index">{{ headline(entry) }}</option></select></label>
        <span class="swipe-hint">{{ t('Листай ← →', 'Swipe ← →') }}</span>
      </div>
      <div ref="strip" class="story-strip" role="region" :aria-label="t('Лента статей', 'Article carousel')" tabindex="0" @scroll.passive="onScroll" @wheel.passive="beginScroll" @pointerdown.passive="beginScroll" @keydown.self="keys">
        <article v-for="(entry, index) in news" :key="entry.id" class="story" :data-secret="entry.id" :aria-labelledby="'headline-' + entry.id" :inert="current !== index">
          <div class="story-kicker">
            <span class="news-status" :class="statusTone(entry.id)">{{ status(entry) }}</span>
            <time v-if="entry.checked" :datetime="entry.checked">{{ t('Проверено', 'Checked') }} {{ entry.checked }}</time>
          </div>
          <h3 :id="'headline-' + entry.id">{{ headline(entry) }}</h3>
          <p class="story-deck">{{ entry.name }}</p>
          <div class="story-top">
            <p class="standfirst"><SecretPhrase :text="local(entry.summary)" @explain="annotation?.open($event)" /></p>
            <button v-if="entry.art && annotations[entry.name]?.art" type="button" class="engraving" :aria-label="t('Подробнее о предмете', 'Item details') + ' · ' + entry.name" aria-haspopup="dialog" @click="annotation?.open(entry.name)">
              <img :src="base + 'unique-icons/' + entry.art" alt="" loading="lazy" draggable="false"><span>{{ entry.name }}</span><Info :size="14" aria-hidden="true" />
            </button>
            <figure v-else-if="entry.baseArt || entry.art" class="engraving"><img :src="base + (entry.baseArt ? 'base-art/' + entry.baseArt : 'unique-icons/' + entry.art)" alt="" loading="lazy" draggable="false"><figcaption>{{ entry.name }}</figcaption></figure>
          </div>
          <div class="story-columns">
            <section class="dispatch"><h4>{{ t('Что известно', 'What we know') }}</h4>
              <ul><li v-for="(step, stepIndex) in entry.steps" :key="stepIndex"><SecretPhrase :text="local(step)" @explain="annotation?.open($event)" /></li></ul>
            </section>
            <aside class="factbox">
              <h4><BookOpen :size="17" aria-hidden="true" />{{ t('Редакционная пометка', 'Editor’s note') }}</h4>
              <p v-if="entry.caution"><SecretPhrase :text="local(entry.caution)" @explain="annotation?.open($event)" /></p>
              <h4>{{ t('Источники', 'Sources') }}</h4>
              <ul>
                <li v-if="entry.seconds !== undefined"><a :href="chapterUrl(entry.seconds)" target="_blank" rel="noopener noreferrer">{{ t('В ролике', 'In the video') }} {{ timestamp(entry.seconds) }} <ExternalLink :size="12" aria-hidden="true" /></a></li>
                <li v-for="source in entry.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }} <ExternalLink :size="12" aria-hidden="true" /></a></li>
              </ul>
            </aside>
          </div>
          <footer class="story-end"><span>{{ t('Вестник Рэкласта', 'Wraeclast Gazette') }} · {{ index + 1 }}</span><a :href="viewHref(viewPath('Сплетни', entry.id))"><LinkIcon :size="15" aria-hidden="true" />{{ t('Ссылка на статью', 'Article permalink') }}</a></footer>
        </article>
      </div>
      <nav class="folio" :aria-label="t('Страницы газеты', 'Newspaper pages')">
        <button v-for="(entry, index) in news" :key="entry.id" type="button" :aria-current="current === index ? 'page' : undefined" :aria-label="t('Страница', 'Page') + ' ' + (index + 1) + ': ' + headline(entry)" @click="turn(index)">{{ index + 1 }}</button>
      </nav>
      <div class="wire"><span>{{ t('Редакционный выпуск · вручную отобранные источники, автообновление не подключено', 'Editorial edition · curated sources, automatic updates not connected') }}</span><div><a href="https://www.reddit.com/r/PathOfExile2/top/?t=day" target="_blank" rel="noopener noreferrer">{{ t('Топ Reddit за день', 'Reddit top today') }} <ExternalLink :size="13" aria-hidden="true" /></a><a href="https://www.reddit.com/r/PathOfExile2/top/?t=week" target="_blank" rel="noopener noreferrer">{{ t('Топ за неделю', 'Top this week') }} <ExternalLink :size="13" aria-hidden="true" /></a></div></div>
    </div>
    <SecretAnnotation ref="annotation" />
  </section>
</template>

<script setup lang="ts">
import type { Phrase, Secret } from './secrets.ts';

import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, Info, Link as LinkIcon } from 'lucide-vue-next';
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { viewHref, viewPath } from '#shared/catalog/catalog-route.ts';
import { english } from '#i18n/locale.ts';
import { annotations } from './annotations.ts';
import { chapterUrl, secrets, timestamp } from './secrets.ts';

import SecretAnnotation from './SecretAnnotation.vue';
import SecretPhrase from './SecretPhrase.vue';

const props = defineProps<{ selected: string }>();
const emit = defineEmits<{ back: [] }>();
const base = import.meta.env.BASE_URL;
const t = (ru: string, en: string) => english ? en : ru;
const local = (phrase: Phrase) => t(phrase.ru, phrase.en);
const news = secrets.filter(entry => entry.type !== 'route' && entry.id !== 'prospero');
const headline = (entry: Secret) => english ? (entry.enHeadline || entry.name) : (entry.ruName || entry.name);
const statusTone = (id: string) => id === 'gatecrasher-research' ? 'resolved' : id === 'echo-of-kalandra' ? 'disabled' : 'unverified';
function status(entry: Secret): string {
  if (entry.id === 'absent-amulet')
    return t('История с рынка', 'Market story');

  if (entry.id === 'gatecrasher-research')
    return t('Разобрано патчем 1.0.1', 'Resolved by patch 1.0.1');

  if (entry.id === 'echo-of-kalandra')
    return t('Официально отключено', 'Officially disabled');

  return t('Неподтверждённая зацепка', 'Unverified lead');
}

const current = ref(Math.max(0, news.findIndex(entry => entry.id === props.selected)));
const annotation = useTemplateRef('annotation');
const strip = useTemplateRef<HTMLElement>('strip');
let frame = 0;
let resize: ResizeObserver | undefined;
let previousWidth = 0;
let lock = 0;
let turning = false;
let bootPending = window.lootBoot !== undefined;
// Chromium's scrollIntoView can snap the strip to a neighbour while an article button
// is being focused (including the first click behind the boot screen). That is not paging.
let manualUntil = 0;
function position(index: number): number {
  const track = strip.value;
  const slide = track?.children[index];
  if (!track || !(slide instanceof HTMLElement))
    return 0;

  return track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
}

function turn(index: number, smooth = true): void {
  const track = strip.value;
  if (!track || index < 0 || index >= news.length)
    return;

  current.value = index;
  turning = true;
  manualUntil = 0;
  cancelAnimationFrame(frame);
  frame = 0;
  window.clearTimeout(lock);
  track.scrollTo({
    left: position(index),
    behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
  });
  lock = window.setTimeout(() => {
    // Finish the requested movement instead of selecting whichever slide happened
    // to be under the viewport during a layout, focus or scroll-snap adjustment.
    if (Math.abs(track.scrollLeft - position(index)) > 2)
      track.scrollTo({ left: position(index), behavior: 'instant' });

    turning = false;
  }, smooth ? 500 : 50);
}

function beginScroll(event: PointerEvent | WheelEvent): void {
  if (event instanceof WheelEvent && !event.deltaX && !event.shiftKey)
    return;

  if (event instanceof PointerEvent && event.pointerType === 'mouse' && event.target !== strip.value)
    return;

  window.clearTimeout(lock);
  turning = false;
  manualUntil = performance.now() + 1200;
}

function onScroll(): void {
  if (frame || turning || bootPending)
    return;

  frame = requestAnimationFrame(() => {
    frame = 0;
    const track = strip.value;
    if (turning || bootPending || !track?.clientWidth)
      return;

    // Only a reader's scroll gesture can choose a different article. Layout,
    // focus, and browser auto-scrolling must keep the chosen article aligned.
    if (performance.now() > manualUntil) {
      if (Math.abs(track.scrollLeft - position(current.value)) > 2)
        turn(current.value, false);

      return;
    }

    manualUntil = performance.now() + 1200;
    const closest = [...track.children].reduce((best, slide, index) => Math.abs(slide.getBoundingClientRect().left - track.getBoundingClientRect().left) < Math.abs(track.children[best]!.getBoundingClientRect().left - track.getBoundingClientRect().left) ? index : best, 0);
    current.value = closest;
  });
}

function bootReady(): void {
  bootPending = false;
  turn(current.value, false);
}

function choose(event: Event): void {
  if (event.target instanceof HTMLSelectElement)
    turn(Number(event.target.value));
}

function keys(event: KeyboardEvent): void {
  const index = event.key === 'ArrowRight' ? current.value + 1 : event.key === 'ArrowLeft' ? current.value - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? news.length - 1 : undefined;
  if (index === undefined)
    return;

  event.preventDefault();
  turn(index);
}

function reveal(): void {
  const index = news.findIndex(entry => entry.id === props.selected);
  turn(index < 0 ? 0 : index, false);
}

onMounted(async () => {
  await nextTick();
  reveal();
  if (bootPending) {
    if (window.lootBoot === undefined)
      bootReady();
    else
      window.addEventListener('loot-ready', bootReady, { once: true });
  }

  if (strip.value) {
    previousWidth = strip.value.clientWidth;
    resize = new ResizeObserver(() => {
      const width = strip.value?.clientWidth ?? 0;
      if (width > 0 && width !== previousWidth) {
        previousWidth = width;
        turn(current.value, false);
      }
    });
    resize.observe(strip.value);
  }
});
watch(() => props.selected, reveal);
onBeforeUnmount(() => {
  window.removeEventListener('loot-ready', bootReady);
  resize?.disconnect();
  cancelAnimationFrame(frame);
  window.clearTimeout(lock);
});
</script>

<style scoped src="./news-paper.css"></style>
