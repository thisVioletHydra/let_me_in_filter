<template>
  <div class="manual-entry">
    <button type="button" class="trigger" aria-label="Добавить кастомное свойство" aria-haspopup="dialog" :aria-disabled="Boolean(blocked)" :title="blocked" @click="show"><Plus :size="15" /> Свойство</button>
    <small v-if="blocked" class="entry-hint">{{ blocked }}</small>
    <small v-else class="entry-hint">Тестовая настройка</small>
  </div>
  <dialog ref="dialog" class="manual-affixes" aria-label="Добавить кастомное свойство" @click.self="close" @keydown.esc.stop.prevent="close" @cancel.prevent="close" @close="opened = false">
    <div v-if="opened" class="manual-window">
      <header><div><h2>Добавить кастомное свойство</h2><p>{{ item.base.name }} · ilvl {{ item.level }}</p></div><button type="button" aria-label="Закрыть" @click="close"><X :size="20" /></button></header>
      <div class="notice"><FlaskConical :size="17" /><p>Тестовая настройка, не бросок валюты. Добавляем только доступное натуральное свойство из базы крафта. <strong v-if="item.rarity === 'normal'">Белая база станет магической.</strong></p></div>
      <label class="search"><Search :size="17" /><input ref="search" v-model="query" type="search" aria-label="Поиск свойства" placeholder="+1 to Level of all Spell Skills…" /></label>
      <div class="filters" role="group" aria-label="Тип свойства">
        <button v-for="entry in sides" :key="entry.id" type="button" :aria-pressed="side === entry.id" @click="side = entry.id">{{ entry.label }}</button>
        <span>Найдено: {{ filtered.length }}</span>
      </div>
      <div class="options">
        <p v-if="!filtered.length" class="empty">Нет подходящих свойств. Проверь уровень предмета, тип базы и свободные слоты.</p>
        <button v-for="entry in filtered" :key="entry.key" type="button" class="option" :aria-pressed="chosen?.key === entry.key" @click="pick(entry)">
          <span class="tier" :data-side="entry.mod.affix">{{ entry.mod.affix === 'p' ? 'P' : 'S' }}{{ entry.tier ?? '—' }}</span>
          <span class="stat"><b lang="en">{{ entry.mod.text }}</b><small v-if="entry.mod.ru" lang="ru">{{ entry.mod.ru }}</small></span>
          <span class="ilvl">ilvl {{ entry.mod.level }}</span>
        </button>
      </div>
      <footer>
        <div v-if="chosen" class="selection"><strong lang="en">{{ chosen.mod.text }}</strong><div v-if="ranges.length" class="rolls"><label v-for="(bound,index) in ranges" :key="index">[{{ bound.min }}–{{ bound.max }}]<input v-model.number="rolls[index]" type="number" :min="bound.min" :max="bound.max" :step="bound.step" :aria-label="'Значение ' + (index+1)" /></label><small>По умолчанию максимум диапазона.</small></div><small v-else>Фиксированное значение.</small></div>
        <div v-else class="selection"><small>Выбери свойство из списка.</small></div>
        <button type="button" class="confirm" :disabled="!valid || Boolean(blocked)" @click="confirm">Добавить тестовое свойство</button>
      </footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import type { CraftData, Item, ManualSelection, PoolMod } from './sim/index.ts';

import { FlaskConical, Plus, Search, X } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { affixKey, make, manualCandidates, manualRanges, tierOf, validManualRolls } from './sim/index.ts';

type Choice = { key: string, tier?: number, mod: PoolMod };
const props = defineProps<{ data: CraftData, item: Item, blocked?: string }>();
const emit = defineEmits<{ add: [selection: ManualSelection], release: [] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const search = useTemplateRef<HTMLInputElement>('search');
const opened = ref(false);
const query = ref('');
const side = ref<'all' | 'p' | 's'>('all');
const chosen = ref<Choice>();
const rolls = ref<number[]>([]);
const sides = [{ id: 'all', label: 'Все' }, { id: 'p', label: 'Префиксы' }, { id: 's', label: 'Суффиксы' }] as const;
const candidates = computed(() => manualCandidates(props.data, props.item));
const filtered = computed(() => {
  const words = query.value.toLowerCase().trim().split(/\s+/u).filter(Boolean);

  return candidates.value.filter(mod => (side.value === 'all' || mod.affix === side.value) && words.every(word => [mod.text, mod.ru ?? '', mod.group].some(text => text.toLowerCase().includes(word))))
    .map(mod => ({ key: affixKey(mod), tier: tierOf(props.data, props.item, make(mod, () => 0))?.tier, mod }))
    .sort((a, b) => (a.tier ?? 99) - (b.tier ?? 99) || a.mod.text.localeCompare(b.mod.text));
});
const ranges = computed(() => manualRanges(chosen.value?.mod.text ?? ''));
const valid = computed(() => chosen.value && candidates.value.some(mod => affixKey(mod) === chosen.value?.key) && validManualRolls(chosen.value.mod.text, rolls.value));

function pick(entry: Choice): void {
  chosen.value = entry;
  rolls.value = manualRanges(entry.mod.text).map(bound => bound.max);
}
function close(): void {
  dialog.value?.close();
  opened.value = false;
}
function show(): void {
  if (props.blocked)
    return;

  emit('release');
  query.value = '';
  side.value = 'all';
  chosen.value = undefined;
  rolls.value = [];
  opened.value = true;
  dialog.value?.showModal();
  if (matchMedia('(pointer: fine)').matches)
    void nextTick(() => search.value?.focus({ preventScroll: true }));
}
function confirm(): void {
  const entry = chosen.value;
  if (!entry || !valid.value || props.blocked)
    return;

  emit('add', { key: entry.key, rolls: [...rolls.value] });
  close();
}
defineExpose({ show });
</script>

<style scoped>
.manual-entry { display:flex; align-items:center; gap:8px; margin-top:6px; min-height:30px; }
.trigger { display:inline-flex; align-items:center; gap:5px; flex:none; padding:4px 9px; border:1px solid var(--stroke); border-radius:8px; background:var(--card); color:var(--accent); font:inherit; font-size:12px; cursor:pointer; }
.trigger[aria-disabled=true] { color:var(--muted); cursor:help; border-style:dashed; }
.entry-hint { color:var(--muted); font-size:11px; line-height:1.25; }
.manual-affixes { width:min(680px,calc(100vw - 20px)); max-width:none; max-height:calc(100dvh - 20px); padding:0; border:1px solid var(--line-hover); border-radius:17px; background:var(--panel); color:var(--text); overflow:hidden; }
.manual-affixes::backdrop { background:#040710b8; backdrop-filter:blur(4px); }
.manual-window { display:flex; flex-direction:column; gap:10px; padding:14px; height:min(720px,calc(100dvh - 26px)); box-sizing:border-box; overflow:auto; }
header { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
h2,p { margin:0; }
h2 { font-size:18px; }
header p { color:var(--muted); font-size:13px; margin-top:3px; }
button,input { font:inherit; color:inherit; border:1px solid var(--stroke); border-radius:8px; background:var(--card); }
button { cursor:pointer; }
header button { display:grid; place-items:center; width:36px; height:36px; padding:0; flex:none; }
button:focus-visible,input:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.notice { display:flex; align-items:flex-start; gap:8px; border:1px solid #a5844655; background:#ad82321a; border-radius:9px; padding:8px; color:var(--text); font-size:12px; line-height:1.4; }
.notice svg { color:#e6c17a; flex:none; margin-top:1px; }
.notice strong { color:#e6c17a; }
.search { display:flex; align-items:center; gap:7px; padding:0 10px; border:1px solid var(--stroke); background:var(--well); border-radius:10px; color:var(--muted); }
.search input { flex:1; min-width:0; border:none; padding:10px 0; background:none; font-size:13px; }
.filters { display:flex; flex-wrap:wrap; gap:5px; align-items:center; }
.filters button { padding:5px 9px; font-size:12px; }
.filters button[aria-pressed=true] { color:var(--accent); border-color:var(--accent); background:var(--accent-wash); }
.filters span { margin-left:auto; color:var(--muted); font-size:11px; }
.options { flex:1 1 0; min-height:80px; scrollbar-gutter:stable; overflow:auto; display:grid; align-content:start; gap:5px; scrollbar-width:thin; }
.option { user-select:none; -webkit-user-select:none; display:grid; grid-template-columns:34px minmax(0,1fr) auto; gap:8px; align-items:center; padding:8px; text-align:left; line-height:1.3; }
.option:hover { border-color:var(--line-hover); }
.option[aria-pressed=true] { border-color:var(--accent); background:var(--accent-wash); }
.option:focus-visible { outline-offset:-3px; }
.tier { color:#f29c9c; font-size:13px; font-weight:800; text-align:center; padding:5px 0; border-radius:6px; background:#d64d4818; }
.tier[data-side=s] { color:#93c7ff; background:#507ad31a; }
.stat { min-width:0; overflow-wrap:anywhere; }
.stat b { display:block; font-size:13px; white-space:pre-line; }
.stat small { display:block; color:var(--muted); font-size:11px; white-space:pre-line; }
.ilvl { color:var(--muted); font-size:11px; }
.empty { font-size:13px; color:var(--muted); padding:10px; }
footer { display:flex; flex-wrap:wrap; align-items:center; gap:8px; border-top:1px solid var(--stroke); padding-top:10px; }
.selection { flex:1 1 220px; min-width:0; display:grid; gap:4px; }
.selection strong { font-size:13px; white-space:pre-line; }
.selection small { color:var(--muted); font-size:11px; }
.rolls { display:flex; flex-wrap:wrap; align-items:center; gap:5px 8px; }
.rolls label { display:flex; align-items:center; gap:5px; color:var(--muted); font-size:11px; }
.rolls input { width:65px; padding:4px 6px; }
.confirm { flex:none; padding:9px 11px; background:var(--accent-wash); border-color:var(--accent); font-size:13px; font-weight:700; }
.confirm:disabled { opacity:.45; cursor:default; }
@media(max-width:520px) { .manual-window { padding:10px; gap:8px; } h2 { font-size:16px; } .confirm { width:100%; min-height:44px; } .trigger { min-height:36px; } }
</style>
