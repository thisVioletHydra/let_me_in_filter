<template>
  <section class="waystones page-body" aria-labelledby="waystones-title">
    <header class="page-head">
      <div>
        <h1 id="waystones-title">{{ t('Путевые камни', 'Waystones') }}</h1>
        <p>{{ t('Фильтр опасных свойств карт', 'Map modifier filter') }}</p>
      </div>
      <button class="back" type="button" @click="emit('back')"><ArrowLeft :size="16" aria-hidden="true" />{{ t('Все предметы', 'All items') }}</button>
    </header>

    <div class="waystone-hero">
      <div class="hero-copy">
        <span class="eyebrow"><Map :size="15" aria-hidden="true" />{{ t('Подготовка к Атласу', 'Atlas preparation') }}</span>
        <h2>{{ t('Отсеки то, что не переживёт твой билд', 'Filter out what your build cannot handle') }}</h2>
        <p>{{ t('Отметь неподходящие свойства, скопируй регулярку и вставь её в поиск тайника. Подсветятся камни без отмеченных свойств.', 'Select unwanted modifiers, copy the regex and paste it into stash search. Waystones without the selected modifiers will be highlighted.') }}</p>
        <div class="hero-steps">
          <button type="button" @click="goToModifiers"><span>1</span>{{ t('Выбрать свойства', 'Select modifiers') }}<ChevronRight :size="14" aria-hidden="true" /></button>
          <span><span>2</span>{{ t('Скопируй и ищи', 'Copy and search') }}</span>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="atlas-orbit"></div>
        <img :src="art" alt="" draggable="false" width="80" height="80">
        <ShieldCheck :size="28" class="hero-shield" />
      </div>
    </div>

    <div class="preparation">
      <aside class="regex-panel" aria-labelledby="regex-title">
        <div class="panel-heading">
          <span class="panel-icon"><Search :size="21" aria-hidden="true" /></span>
          <div><h2 id="regex-title">{{ t('Регулярка для тайника', 'Stash search regex') }}</h2><p>{{ t('Ищет камни без выбранных свойств', 'Finds waystones without selected modifiers') }}</p></div>
        </div>
        <div class="selection-count">
          <strong>{{ selected.length }}</strong>
          <span>{{ t('исключено из', 'excluded of') }} <b>{{ data.mods.length }}</b><small>{{ t('свойств в списке', 'listed modifiers') }}</small></span>
        </div>
        <div class="length-heading">
          <span>{{ t('Язык игры', 'Game language') }}</span>
          <div class="language-control" role="group" :aria-label="t('Язык игрового клиента', 'Game client language')">
            <button v-for="lang in languages" :key="lang" type="button" :aria-pressed="language === lang" @click="setLanguage(lang)">{{ lang }}</button>
          </div>
        </div>
        <div class="regex-preview" :class="{ exceeded: tooLong }">
          <code v-if="query" data-testid="waystone-query">{{ query }}</code>
          <p v-else>{{ t('Ничего не исключено. Выбери свойства ниже.', 'Nothing excluded. Select modifiers below.') }}</p>
        </div>
        <div class="meter-label"><span>{{ t('Длина запроса', 'Query length') }}</span><strong :class="{ exceeded: tooLong }">{{ query.length }} / {{ searchLimit }}</strong></div>
        <div class="meter" aria-hidden="true"><span :class="{ exceeded: tooLong }" :style="{ transform: 'scaleX(' + Math.min(query.length / searchLimit, 1) + ')' }"></span></div>
        <p v-if="tooLong" class="limit-warning" role="alert"><AlertTriangle :size="17" aria-hidden="true" />{{ t('Лимит поиска превышен. Сними несколько отметок или смени язык.', 'Search limit exceeded. Deselect a few modifiers or switch language.') }}</p>
        <button class="copy-regex" type="button" :disabled="!query || tooLong" @click="copy">
          <component :is="feedback === 'done' ? Check : Copy" :size="18" aria-hidden="true" />{{ feedback === 'done' ? t('Скопировано', 'Copied') : t('Скопировать регулярку', 'Copy regex') }}
        </button>
        <p class="copy-status" role="status">{{ feedback === 'done' ? t('Готово. Вставь в поиск тайника в игре.', 'Ready. Paste into stash search in the game.') : feedback === 'error' ? t('Буфер обмена недоступен. Выдели запрос и скопируй вручную.', 'Clipboard unavailable. Select and copy the query manually.') : '' }}</p>
        <details v-if="selected.length" class="selected-preview">
          <summary>{{ t('Твои исключения', 'Your exclusions') }} ({{ selected.length }})</summary>
          <div>
            <button v-for="mod in selected.slice(0, 6)" :key="mod.id" type="button" :aria-label="t('Снять отметку: ', 'Deselect: ') + mod.en" @click="toggle(mod.id)">{{ english ? mod.en : mod.ru }}<X :size="13" aria-hidden="true" /></button>
            <span v-if="selected.length > 6">+{{ selected.length - 6 }}</span>
          </div>
        </details>
      </aside>

      <div class="modifiers">
        <header class="modifier-heading">
          <div><h2 ref="modifierHeading" tabindex="-1">{{ t('Что исключить?', 'What to exclude?') }}</h2><p>{{ t('Отметка исключает это свойство из поиска.', 'Checking a modifier excludes it from the search.') }}</p></div>
          <div class="reset-actions">
            <button type="button" :disabled="isDefault" @click="restoreDefault"><RotateCcw :size="15" aria-hidden="true" />{{ t('По умолчанию', 'Default selection') }}</button>
            <button type="button" :disabled="selected.length === 0" @click="clear"><X :size="15" aria-hidden="true" />{{ t('Очистить', 'Clear') }}</button>
          </div>
        </header>
        <section v-for="group in groups" :key="group.title" class="mod-group" :aria-labelledby="group.id">
          <header class="group-head">
            <span class="group-icon"><component :is="group.icon" :size="22" aria-hidden="true" /></span>
            <div><h3 :id="group.id">{{ t(group.title, group.en) }}</h3><p>{{ t(group.description, group.descriptionEn) }}</p></div>
            <span class="group-count">{{ group.mods.filter(mod => picked.has(mod.id)).length }} / {{ group.mods.length }}</span>
          </header>
          <ul class="mods-grid">
            <li v-for="mod in group.mods" :key="mod.id">
              <label class="modifier" :class="{ chosen: picked.has(mod.id) }" :data-mod-id="mod.id">
                <input type="checkbox" :aria-label="english ? mod.en : mod.ru" :checked="picked.has(mod.id)" @change="toggle(mod.id)">
                <span class="mod-icon" aria-hidden="true"><component :is="modIcons[mod.id] ?? group.icon" :size="20" /></span>
                <span class="mod-copy"><ModTerm :en="mod.en" :ru="mod.ru" /><small v-if="!english">{{ mod.ru }}</small></span>
                <span class="checkbox" aria-hidden="true"><Check :size="14" /></span>
              </label>
            </li>
          </ul>
        </section>
        <a class="data-source" :href="data.source" target="_blank" rel="noopener">{{ t('Свойства из PoE2DB', 'Modifiers from PoE2DB') }} · {{ data.checked }} <ExternalLink :size="13" aria-hidden="true" /></a>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue';

import { AlertTriangle, ArrowLeft, Check, ChevronRight, CircleDot, Copy, Crosshair, Droplets, ExternalLink, Eye, Flame, FlaskConical, Gauge, Heart, HeartPulse, Hourglass, Link, Map, RotateCcw, Search, Shield, ShieldAlert, ShieldCheck, Skull, Snowflake, Sparkles, Swords, Target, Wind, X, Zap } from 'lucide-vue-next';
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { english } from '#i18n/locale.ts';
import { useGameLanguage } from '#shared/studio/game-language.ts';
import { useStoredSet } from '#shared/studio/use-stored-set.ts';
import { searchLimit, waystoneRegex } from './waystone-regex.ts';

import data from './data/waystone-mods.json';
import ModTerm from '#shared/components/ModTerm.vue';

const emit = defineEmits<{ back: [] }>();
const t = (ru: string, en: string) => english ? en : ru;
const art = import.meta.env.BASE_URL + 'item-icons/ref-waystone.webp';
const { picked, toggle, clear } = useStoredSet('loot.waystone-avoid', data.default);
const { language, setLanguage } = useGameLanguage(english ? 'EN' : 'RU');
const languages = ['RU', 'EN'] as const;
const selected = computed(() => data.mods.filter(mod => picked.value.has(mod.id)));
const query = computed(() => waystoneRegex(picked.value, language.value));
const tooLong = computed(() => query.value.length > searchLimit);
const isDefault = computed(() => selected.value.length === data.default.length && data.default.every(id => picked.value.has(id)));

const modifierHeading = useTemplateRef<HTMLElement>('modifierHeading');

function goToModifiers(): void {
  modifierHeading.value?.focus({ preventScroll: true });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  modifierHeading.value?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}

function restoreDefault(): void {
  clear();
  data.default.forEach(toggle);
}

const groups = [
  { id: 'player-mods', title: 'Игрок', en: 'Player', description: 'Сопротивления и восстановление', descriptionEn: 'Resistances and recovery', icon: Shield },
  { id: 'curse-mods', title: 'Проклятия и земля', en: 'Curses and ground', description: 'Проклятия и эффекты на земле', descriptionEn: 'Curses and ground effects', icon: Flame },
  { id: 'damage-mods', title: 'Урон монстров', en: 'Monster damage', description: 'Урон, скорость и попадания', descriptionEn: 'Damage, speed and hits', icon: Swords },
  { id: 'defence-mods', title: 'Живучесть монстров', en: 'Monster defences', description: 'Здоровье и защита противников', descriptionEn: 'Enemy life and defences', icon: Skull },
].map(group => ({ ...group, mods: data.mods.filter(mod => mod.group === group.title) }));

const modIcons: Record<string, Component> = {
  'max-res': ShieldAlert,
  'recovery': HeartPulse,
  'cooldown': Hourglass,
  'flask': FlaskConical,
  'enfeeble': Sparkles,
  'chains': Link,
  'weakness': ShieldAlert,
  'ignited': Flame,
  'chilled': Snowflake,
  'shocked': Zap,
  'penetration': ShieldAlert,
  'crit': Crosshair,
  'damage': Swords,
  'speed': Gauge,
  'projectiles': Target,
  'area': CircleDot,
  'fire': Flame,
  'cold': Snowflake,
  'lightning': Zap,
  'chaos': Skull,
  'ailments': Sparkles,
  'poison': Droplets,
  'bleeding': Droplets,
  'break': ShieldAlert,
  'accuracy': Eye,
  'stun': CircleDot,
  'life': Heart,
  'energy': Shield,
  'ele-res': ShieldCheck,
  'armoured': Shield,
  'evasive': Wind,
  'crit-res': Crosshair,
  'threshold': ShieldAlert,
  'curse-effect': Sparkles,
  'rare-mod': Sparkles,
};

const feedback = ref<'idle' | 'done' | 'error'>('idle');
let timer: ReturnType<typeof setTimeout> | undefined;

function resetFeedback(): void {
  clearTimeout(timer);
  feedback.value = 'idle';
}

watch(query, resetFeedback);
onBeforeUnmount(resetFeedback);

async function copy(): Promise<void> {
  const text = query.value;
  if (!text || tooLong.value)
    return;

  resetFeedback();

  try {
    await navigator.clipboard.writeText(text);
    if (text !== query.value)
      return;

    feedback.value = 'done';
  } catch {
    if (text !== query.value)
      return;

    feedback.value = 'error';
  }

  timer = setTimeout(resetFeedback, 3000);
}
</script>

<style scoped src="./waystone-regex.css"></style>
