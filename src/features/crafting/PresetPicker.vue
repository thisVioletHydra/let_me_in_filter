<template>
  <div class="picker">
    <button ref="trigger" class="preset-trigger" type="button" aria-haspopup="dialog" :aria-expanded="opened" :aria-pressed="Boolean(current)" :title="current?.title ?? label('Пресеты', 'Presets')" @click="show"><BookOpen :size="16" aria-hidden="true" /><span>{{ label('Пресеты', 'Presets') }}</span><Check v-if="current" :size="14" aria-hidden="true" /><ChevronDown v-else :size="14" aria-hidden="true" /></button>
    <dialog ref="dialog" class="preset-dialog" :aria-label="label('Выбор пресета', 'Choose a preset')" @click.self="hide" @keydown.esc.stop @close="closed">
      <div class="window">
        <header class="head">
          <div><h2>{{ label('Выбор пресета', 'Choose a preset') }}</h2><p>{{ current ? label('Текущий рецепт:', 'Current recipe:') + ' ' + localized(current.title) : label('Свободный крафт', 'Free crafting') }}</p></div>
          <button ref="close" type="button" :aria-label="label('Закрыть', 'Close')" @click="hide"><X :size="22" /></button>
        </header>
        <label class="search"><Search :size="20" aria-hidden="true" /><input ref="search" v-model="query" type="search" :placeholder="label('Название, база, свойства или валюта…', 'Name, base, modifiers or currency…')" :aria-label="label('Поиск пресета', 'Search presets')"></label>
        <nav class="groups" :aria-label="label('Тип предмета', 'Item type')">
          <button type="button" :aria-pressed="!category" @click="category = ''"><LayoutGrid :size="16" />{{ label('Все', 'All') }} <small>{{ presets.length }}</small></button>
          <button v-for="section in categories" :key="section.cls" type="button" :aria-pressed="category === section.cls" @click="category = section.cls">{{ english ? section.cls : section.name }} <small>{{ section.list.length }}</small></button>
        </nav>
        <div ref="results" class="results">
          <p class="result-count" aria-live="polite">{{ label('Найдено:', 'Found:') }} {{ found.length }}</p>
          <section v-for="section in grouped" :key="section.cls">
            <h3>{{ english ? section.cls : section.name }} <small>{{ section.list.length }}</small></h3>
            <div class="tiles">
              <button v-for="entry in section.list" :key="entry.id" type="button" class="tile" :data-preset="entry.id" :aria-label="localized(entry.title)" :aria-pressed="entry.id === chosen?.id" @click="chosen = entry">
                <BaseThumbnail v-if="baseOf(entry)?.art" :file="baseOf(entry)!.art!" class="preview" />
                <Gem v-else :size="26" class="preview-icon" aria-hidden="true" />
                <span class="info">
                  <strong>{{ localized(entry.title) }}</strong>
                  <span class="base">{{ entry.base }} · ilvl {{ entry.level }}</span>
                  <span class="source">{{ entry.source ? localized(entry.source.label) : label('Без внешнего источника', 'No external source') }}</span>
                  <span v-if="entry.magicMod" class="seed-label">{{ label('Готовая синяя база', 'Starting magic base') }}{{ entry.magicSuffix ? ' · 2 mods' : ' · 1 mod' }}</span>
                  <span class="meta">{{ label('Этапов:', 'Stages:') }} {{ entry.steps.length }}<span v-if="entry.steps.some(step => step.need?.length)" class="risk">{{ label('Проверки модов', 'Modifier checkpoints') }}</span><span v-if="entry.id === current?.id" class="active"><Check :size="13" />{{ label('Активен', 'Active') }}</span></span>
                </span>
                <span class="mark" aria-hidden="true"><Check v-if="entry.id === chosen?.id" :size="16" /></span>
              </button>
            </div>
          </section>
          <p v-if="!found.length" class="empty">{{ label('Ничего не найдено. Попробуй другое свойство или базу.', 'Nothing found. Try another modifier or base.') }}</p>
        </div>
        <footer>
          <div class="chosen"><strong>{{ chosen ? localized(chosen.title) : label('Выбери рецепт', 'Choose a recipe') }}</strong><small v-if="chosen && current?.id !== chosen.id && dirty">{{ label('Текущий крафт будет заменён.', 'Your current craft will be replaced.') }}</small><small v-else-if="chosen">{{ chosen.base }} · ilvl {{ chosen.level }}</small><small v-if="chosen?.magicMod" class="chosen-seed">{{ label('Преднастроенная база для теста: купить или найти с этими свойствами; не результат броска валютой.', 'Preset test base: buy or find it with these modifiers; not a currency roll.') }} {{ chosen.magicMod }}<template v-if="chosen.magicSuffix"> · {{ chosen.magicSuffix }}</template></small><small v-if="chosen?.note" class="chosen-note">{{ localized(chosen.note) }}</small><small v-if="chosen">{{ label('Стоимость и результат зависят от бросков.', 'Cost and result depend on rolls.') }}</small></div>
          <button type="button" class="apply" :disabled="!chosen" @click="apply"><ArrowRight :size="17" />{{ chosen && chosen.id === current?.id ? label('Вернуться к рецепту', 'Return to recipe') : label('Начать рецепт', 'Start recipe') }}</button>
        </footer>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import type { Base, Preset } from './sim/index.ts';

import { ArrowRight, BookOpen, Check, ChevronDown, Gem, LayoutGrid, Search, X } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { english } from '#i18n/locale.ts';
import { translate } from '#i18n/translate-dom.ts';
import { findPresets, presetClass, presetGroups } from './preset-menu.ts';

import BaseThumbnail from './BaseThumbnail.vue';

const props = defineProps<{ current: Preset | undefined, presets: Preset[], bases: Base[], dirty: boolean }>();
const emit = defineEmits<{ pick: [entry: Preset] }>();
const label = (ru: string, en: string) => english ? en : ru;
const localized = (text: string) => english ? translate(text) : text;
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const search = useTemplateRef<HTMLInputElement>('search');
const close = useTemplateRef<HTMLButtonElement>('close');
const trigger = useTemplateRef<HTMLButtonElement>('trigger');
const results = useTemplateRef<HTMLElement>('results');
const opened = ref(false);
const query = ref('');
const category = ref('');
const chosen = ref<Preset>();
const baseOf = (entry: Preset) => props.bases.find(base => base.name === entry.base);
const categories = computed(() => presetGroups(props.presets, props.bases));
const found = computed(() => findPresets(props.presets.filter(entry => !category.value || presetClass(entry, props.bases) === category.value), props.bases, query.value, translate));
const grouped = computed(() => presetGroups(found.value, props.bases));

watch([query, category], () => {
  if (chosen.value && !found.value.some(entry => entry.id === chosen.value?.id))
    chosen.value = undefined;

  results.value?.scrollTo({ top: 0 });
}, { flush: 'post' });

function show(): void {
  query.value = '';
  category.value = '';
  chosen.value = props.current;
  dialog.value?.showModal();
  opened.value = true;
  void nextTick(() => {
    const focus = matchMedia('(pointer: fine)').matches ? search.value : close.value;
    focus?.focus({ preventScroll: true });
    results.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  });
}

function hide(): void {
  dialog.value?.close();
}

function closed(): void {
  opened.value = false;
  trigger.value?.focus({ preventScroll: true });
}

function apply(): void {
  const entry = chosen.value;
  if (entry === null || entry === undefined)
    return;

  hide();
  if (entry.id !== props.current?.id)
    emit('pick', entry);
}
</script>

<style scoped>
.picker { min-width: 0; }
.preset-trigger { color: var(--text); width: 116px; min-height: 32px; display: flex; align-items: center; justify-content: center; gap: 5px; background: var(--card); border: 1px solid var(--stroke); padding: 6px 9px; white-space: nowrap; }
.preset-trigger svg { flex: none; color: var(--accent); }
.preset-trigger[aria-pressed=true] { background: var(--accent-wash); border-color: var(--accent); }
.preset-dialog { width: min(920px, calc(100vw - 24px)); height: min(760px, calc(100dvh - 24px)); max-width: none; max-height: none; margin: auto; padding: 0; color: var(--text); border: 1px solid var(--stroke); background: var(--canvas); border-radius: 16px; overflow: hidden; }
.preset-dialog::backdrop { background: #000b; }
.window { height: 100%; min-height: 0; box-sizing: border-box; display: grid; grid-template-rows: auto auto auto minmax(0, 1fr) auto; gap: 12px; padding: 17px; }
.head { display: flex; align-items: start; justify-content: space-between; gap: 10px; }
.head h2 { margin: 0; font-size: 22px; line-height: 1.25; }
.head p { margin: 4px 0 0; font-size: 12px; color: var(--muted); overflow-wrap: anywhere; }
.head button, .groups button { background: var(--card); color: var(--text); border: 1px solid var(--stroke); }
.head button:hover, .groups button:hover { border-color: var(--accent); }
.head button { flex: none; width: 40px; height: 40px; display: grid; place-items: center; padding: 0; }
.search { display: flex; min-width: 0; align-items: center; gap: 9px; padding: 0 10px; border: 1px solid var(--stroke); background: var(--card); color: var(--muted); }
.search:focus-within { border-color: var(--accent); }
.search input { flex: 1; min-width: 0; min-height: 42px; border: none; outline: none; box-shadow: none; background: transparent; }
.groups { display: flex; flex-wrap: wrap; max-height: 86px; overflow-y: auto; gap: 6px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: thin; }
.groups button { display: flex; flex: none; align-items: center; gap: 6px; min-height: 38px; padding: 6px 10px; }
.groups button[aria-pressed=true] { border-color: var(--accent); background: var(--accent-wash); }
.groups small, h3 small, .meta { color: var(--muted); font-size: 12px; }
.results { overflow-y: auto; min-height: 0; scrollbar-width: thin; padding-right: 4px; }
.result-count { margin: 0 0 7px; color: var(--muted); font-size: 12px; }
.results section { margin-bottom: 15px; }
.results h3 { display: flex; align-items: baseline; gap: 8px; margin: 6px 0 7px; font-size: 14px; }
.tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.tile { color: var(--text); display: grid; grid-template-columns: 54px minmax(0, 1fr) 20px; min-height: 84px; align-items: center; gap: 10px; padding: 9px; background: var(--panel); border: 1px solid var(--stroke); text-align: left; }
.tile .preview { width: 54px; }
.preview-icon { margin: auto; color: var(--accent); }
.tile[aria-pressed=true] { background: var(--accent-wash); border-color: var(--accent); }
.tile:hover { border-color: var(--accent); }
.info { min-width: 0; display: grid; gap: 5px; }
.info strong { font-size: 14px; line-height: 1.3; overflow-wrap: anywhere; }
.source { color: var(--muted); font-size: 11px; overflow-wrap: anywhere; }
.risk { color: var(--accent); }
.seed-label, .chosen-seed { color:#a9b4ff; font-size:11px; }
.base { color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 10px; }
.active, .mark { color: var(--accent); display: flex; align-items: center; gap: 3px; }
.empty { padding-block: 18px; color: var(--muted); text-align: center; }
footer { border-top: 1px solid var(--stroke); padding-top: 11px; display: flex; align-items: center; gap: 14px; justify-content: space-between; }
.chosen { min-width: 0; display: grid; gap: 3px; overflow-wrap: anywhere; }
.chosen-note { max-height: 84px; overflow: auto; scrollbar-width: thin; }
.chosen small { color: var(--muted); font-size: 12px; }
.apply { color: var(--text); border: 1px solid var(--accent); display: inline-flex; justify-content: center; align-items: center; gap: 8px; flex: none; min-height: 42px; background: var(--accent-wash); border-color: var(--accent); }
.apply:disabled { opacity: .5; }
@media (max-width: 620px) {
  .preset-trigger { color: var(--text); width: 100%; min-height: 40px; }
  .preset-dialog { width: calc(100vw - 12px); height: calc(100dvh - 12px); }
  .window { padding: 12px; gap: 8px; }
  .head h2 { font-size: 19px; }
  .groups { flex-wrap: nowrap; max-height: none; overflow-y: hidden; }
  .head button, .groups button { min-height: 44px; }
  .tiles { grid-template-columns: minmax(0, 1fr); }
  .tile { min-height: 78px; padding: 8px; }
  footer { align-items: stretch; flex-direction: column; gap: 7px; }
  .chosen strong { font-size: 13px; }
  .apply { min-height: 44px; }
}
</style>
