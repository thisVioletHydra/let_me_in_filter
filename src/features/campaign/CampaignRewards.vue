<template>
  <section ref="campaign" class="campaign page-body" aria-labelledby="campaign-title">
    <header class="page-head">
      <div>
        <h1 id="campaign-title">Награды кампании</h1>
        <p class="subtitle">Постоянные бонусы персонажа</p>
      </div>
      <button class="action back" aria-label="Все предметы" title="Все предметы" @click="emit('back')"><ArrowLeft :size="15" aria-hidden="true" /><span>Все предметы</span></button>
    </header>

    <div class="campaign-progress" :class="{ complete: done === total }">
      <div class="progress-emblem"><Trophy v-if="done === total" :size="27" aria-hidden="true" /><ScrollText v-else :size="27" aria-hidden="true" /></div>
      <div class="progress-main">
        <div class="progress-title">
          <span>Прогресс кампании</span>
          <strong><span class="done-value">{{ done }}</span><span class="total-value"> / {{ total }}</span></strong>
        </div>
        <div class="progress-meter" role="progressbar" :aria-label="english ? 'Campaign progress' : 'Прогресс кампании'" :aria-valuenow="done" :aria-valuemax="total" aria-valuemin="0">
          <div :style="{ transform: 'scaleX(' + done / total + ')' }" />
        </div>
        <p v-if="done === total" class="progress-detail"><CheckCircle2 :size="14" aria-hidden="true" /> Все бонусы собраны</p>
        <p v-else class="progress-detail">Отметки сохраняются в этом браузере.</p>
      </div>
      <button ref="reset-button" class="action reset" :disabled="done === 0" @click="showReset"><RotateCcw :size="15" aria-hidden="true" /> Новый персонаж</button>
    </div>

    <div class="reward-toolbar">
      <div class="filters" role="group" aria-label="Показать награды">
        <button ref="all-button" :aria-pressed="rewardFilter === 'all'" @click="rewardFilter = 'all'"><ListChecks :size="15" aria-hidden="true" /><span>Все</span><small>{{ total }}</small></button>
        <button :aria-pressed="rewardFilter === 'remaining'" @click="rewardFilter = 'remaining'"><Circle :size="15" aria-hidden="true" /><span>Осталось</span><small>{{ total - done }}</small></button>
        <button :aria-pressed="rewardFilter === 'completed'" @click="rewardFilter = 'completed'"><CheckCircle2 :size="15" aria-hidden="true" /><span>Взято</span><small>{{ done }}</small></button>
      </div>
    </div>

    <div v-if="visibleActs.length" class="act-grid">
      <article v-for="act in visibleActs" :key="act.key" class="act-card" :class="{ complete: act.done === act.total }" :aria-labelledby="'act-' + act.key">
        <header class="act-banner" :style="{ '--act-art': 'url(' + artBase + act.key + (act.key === 'act-6' ? '.svg)' : '.webp)') }">
          <div class="act-banner-inner">
            <div class="act-heading">
              <span class="act-number" aria-hidden="true">{{ act.number }}</span>
              <div>
                <h2 :id="'act-' + act.key">{{ act.title }}</h2>
                <p class="region-caption">{{ act.region }}</p>
              </div>
            </div>
            <div class="act-progress">
              <span><CheckCircle2 v-if="act.done === act.total" :size="16" aria-hidden="true" />{{ act.done }} / {{ act.total }}</span>
              <div class="act-ticks" aria-hidden="true">
                <i v-for="n in act.total" :key="n" :class="{ filled: n <= act.done }" />
              </div>
            </div>
          </div>
        </header>
        <ul class="reward-list">
          <li v-for="reward in act.rewards" :key="reward.id" class="reward-row" :class="{ taken: picked.has(reward.id), expanded: expanded.has(reward.id) }" @click="toggleRow($event, reward.id)">
            <span class="reward-emblem"><component :is="rewardIcon(reward.options)" :size="20" aria-hidden="true" /></span>
            <div class="reward-copy">
              <button :id="'guide-toggle-' + reward.id" type="button" class="location reward-toggle" :aria-expanded="expanded.has(reward.id)" :aria-controls="'guide-' + reward.id" @click.stop="toggleGuide(reward.id)"><MapPin :size="13" aria-hidden="true" /><span>{{ reward.where }}</span><ChevronDown :size="16" class="guide-chevron" aria-hidden="true" /></button>
              <div :id="'bonus-' + reward.id" class="reward-options">
                <div v-for="(option, index) in reward.options" :key="option.en" class="reward-option">
                  <span v-if="index" class="alternative">или</span>
                  <ModTerm :en="option.en" :ru="option.ru" />
                </div>
              </div>
            </div>
            <label class="check-target" :for="'reward-' + reward.id">
              <input :id="'reward-' + reward.id" type="checkbox" :checked="picked.has(reward.id)" :aria-labelledby="'guide-toggle-' + reward.id" :aria-describedby="'bonus-' + reward.id" @change="toggleReward(reward.id)">
              <span class="check-mark" aria-hidden="true"><Check :size="17" :stroke-width="3" /></span>
            </label>
            <div :id="'guide-' + reward.id" v-show="expanded.has(reward.id)" class="reward-guide" :aria-labelledby="'guide-toggle-' + reward.id" @click.stop>
              <h3>Как получить</h3>
              <ol><li v-for="step in guide(reward.id)[english ? 'en' : 'ru']" :key="step">{{ step }}</li></ol>
              <a :href="guide(reward.id).source" target="_blank" rel="noopener noreferrer">PoE2DB <ExternalLink :size="12" aria-hidden="true" /></a>
            </div>
          </li>
        </ul>
      </article>
    </div>
    <div v-else class="no-rewards">
      <Trophy v-if="rewardFilter === 'remaining'" :size="38" aria-hidden="true" />
      <ScrollText v-else :size="38" aria-hidden="true" />
      <h2>{{ rewardFilter === 'remaining' ? 'Все бонусы собраны' : 'Пока нет взятых наград' }}</h2>
      <p v-if="rewardFilter === 'completed'">Отмечай награды по мере прохождения кампании.</p>
      <button class="action" @click="rewardFilter = 'all'">Показать все награды</button>
    </div>

    <footer class="campaign-source">
      <a :href="data.source" target="_blank" rel="noopener noreferrer">PoE2DB <ExternalLink :size="12" aria-hidden="true" /></a>
    </footer>

    <dialog ref="reset-dialog" class="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description" @close="restoreFocus">
      <h2 id="reset-title"><RotateCcw :size="20" aria-hidden="true" /> Новый персонаж</h2>
      <p id="reset-description">Сбросить все отметки кампании? Это нельзя отменить.</p>
      <div class="dialog-actions">
        <button class="action" autofocus @click="resetDialog?.close()">Отмена</button>
        <button class="action confirm" @click="confirmReset">Сбросить отметки</button>
      </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, BookOpen, Check, ChevronDown, CheckCircle2, Circle, ExternalLink, Flame, FlaskRound, HeartPulse, ListChecks, MapPin, RotateCcw, ScrollText, Shield, Snowflake, Sparkles, Trophy, Zap } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { english } from '#i18n/locale.ts';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { useStoredSet } from '#shared/studio/use-stored-set.ts';

import ModTerm from '#shared/components/ModTerm.vue';
import data from './data/campaign-rewards.json';
import rewardGuides from './data/reward-guides.json';

registerPhrases({
  'Акт 6': 'Act 6',
  'Как получить': 'How to obtain',
  'Постоянные бонусы персонажа': 'Permanent character bonuses',
  'Прогресс кампании': 'Campaign progress',
  'Все бонусы собраны': 'All bonuses collected',
  'Отметки сохраняются в этом браузере.': 'Your progress is saved in this browser.',
  'Новый персонаж': 'New character',
  'Показать награды': 'Show rewards',
  'Осталось': 'Remaining',
  'Взято': 'Collected',
  'Пока нет взятых наград': 'No rewards collected yet',
  'Отмечай награды по мере прохождения кампании.': 'Check off rewards as you progress through the campaign.',
  'Показать все награды': 'Show all rewards',
  'Сбросить все отметки кампании? Это нельзя отменить.': 'Reset all campaign progress? This cannot be undone.',
  'Отмена': 'Cancel',
  'Сбросить отметки': 'Reset progress',
});

type Filter = 'all' | 'remaining' | 'completed';

const emit = defineEmits<{ back: [] }>();
const { picked, toggle, clear } = useStoredSet('loot.campaign-rewards', []);
const rewardFilter = ref<Filter>('all');
const expanded = ref(new Set<string>());
const guide = (id: string) => rewardGuides[id as keyof typeof rewardGuides];

function toggleGuide(id: string): void {
  if (expanded.value.has(id))
    expanded.value.delete(id);
  else
    expanded.value.add(id);
}

function toggleRow(event: MouseEvent, id: string): void {
  if (event.target instanceof Element && !event.target.closest('button, input, label, a, .reward-guide'))
    toggleGuide(id);
}

const campaign = useTemplateRef<HTMLElement>('campaign');
const resetDialog = useTemplateRef<HTMLDialogElement>('reset-dialog');
const resetButton = useTemplateRef<HTMLButtonElement>('reset-button');
const allButton = useTemplateRef<HTMLButtonElement>('all-button');
const artBase = `${import.meta.env.BASE_URL}campaign-art/`;
const details = [
  { key: 'act-1', number: 'I', region: 'Clearfell · Ogham Manor' },
  { key: 'act-2', number: 'II', region: 'Keth · The Spires of Deshar' },
  { key: 'act-3', number: 'III', region: "Jiquani's Machinarium · The Azak Bog" },
  { key: 'act-4', number: 'IV', region: 'Whakapanu Island · Halls of the Dead' },
  { key: 'act-5', number: 'V', region: 'The Cisterns · Blighted Crypt' },
  { key: 'act-6', number: 'VI', region: 'Oriana’s Dream · The Ziggurat Refuge' },
  { key: 'expedition', number: '✦', region: 'Expedition Remnant' },
] as const;
const ids = data.acts.flatMap(act => act.rewards.map(reward => reward.id));
const total = ids.length;
const done = computed(() => ids.filter(id => picked.value.has(id)).length);
const visibleActs = computed(() => data.acts.map((act, index) => ({
  ...details[index]!,
  title: act.title,
  done: act.rewards.filter(reward => picked.value.has(reward.id)).length,
  total: act.rewards.length,
  rewards: act.rewards.filter(reward => rewardFilter.value === 'all' || picked.value.has(reward.id) === (rewardFilter.value === 'completed')),
})).filter(act => act.rewards.length > 0));

function rewardIcon(options: { en: string }[]) {
  if (options.length > 1)
    return Sparkles;

  const entry = options[0]?.en ?? '';
  if (entry.includes('Cold Resistance'))
    return Snowflake;

  if (entry.includes('Fire Resistance'))
    return Flame;

  if (entry.includes('Lightning Resistance'))
    return Zap;

  if (entry.includes('Resistance') || entry.includes('Armour'))
    return Shield;

  if (entry.includes('Spirit'))
    return Sparkles;

  if (entry.includes('Life'))
    return HeartPulse;

  if (entry.includes('Mana'))
    return FlaskRound;

  if (entry.includes('Book') || entry.includes('Passive Skill Point'))
    return BookOpen;

  return ScrollText;
}

async function toggleReward(id: string): Promise<void> {
  const before = Array.from(campaign.value?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []);
  const position = before.findIndex(input => input.id === 'reward-' + id);
  const hadFocus = position >= 0 && document.activeElement === before[position];
  toggle(id);
  if (!hadFocus || rewardFilter.value === 'all')
    return;

  await nextTick();
  const after = Array.from(campaign.value?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []);

  (after[Math.min(position, after.length - 1)] ?? allButton.value)?.focus();
}

function showReset(): void {
  resetDialog.value?.showModal();
}

function restoreFocus(): void {
  if (done.value > 0) resetButton.value?.focus();
  else allButton.value?.focus();
}

function confirmReset(): void {
  clear();
  rewardFilter.value = 'all';
  resetDialog.value?.close();
}
</script>

<style scoped src="./campaign-rewards.css"></style>
