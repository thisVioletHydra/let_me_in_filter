<template>
  <nav aria-label="Выбор базы">
    <label>
      <span>Основа</span>
      <select :value="current" @change="change">
        <option value="">Общее</option>
        <optgroup v-for="group in groups" :key="group.title" :label="group.title">
          <option v-for="item in group.items" :key="item.base" :value="item.base">{{ item.base }}</option>
        </optgroup>
      </select>
    </label>
    <button class="general" :aria-pressed="current === ''" @click="emit('choose', '')"><LayoutList /><span>Общее</span></button>
    <div v-for="group in groups" :key="group.title" class="group">
      <button class="category" :aria-expanded="opened.has(group.title)" @click="toggle(group.title)">
        <img draggable="false" :src="art(group.items[0].base)" alt="">
        <span>{{ group.title }}</span>
        <small>{{ group.items.length }}</small>
        <ChevronDown />
      </button>
      <div v-if="opened.has(group.title)" class="bases">
        <button v-for="item in group.items" :key="item.base" :aria-pressed="current === item.base" :title="item.ru" @click="emit('choose', item.base)">
          <img draggable="false" :src="art(item.base)" alt="">
          <span>{{ item.base }}<small>{{ item.level }}+ · {{ item.hint }}</small></span>
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { ChevronDown, LayoutList } from 'lucide-vue-next';
import { ref, watch } from 'vue';

import { targets } from '../../studio/crafting/targets.ts';

import bases from '../../data/magic-bases.json';
import { khanda, physBases } from '../../data/craft-trees.ts';

const props = defineProps<{ current: string }>();
const emit = defineEmits<{ choose: [name: string] }>();
const items = [
  khanda,
  ...bases.map(item => ({ ...item, hint: item.focus ? item.target : 'Продажа базы' })),
  { base: 'Elegant Crossbow', ru: 'Изящный самострел', kind: 'crossbow', level: 75, hint: 'Дерево: скорость атаки и физический урон' },
  ...physBases.filter(row => !bases.some(item => item.base === row.base)),
  ...targets.filter(row => !bases.some(item => item.base === row.base)).map(item => ({ ...item, hint: item.input.RU })),
];
const groups = [
  { title: 'Обувь', kinds: ['boots'] },
  { title: 'Шлемы и перчатки', kinds: ['helm', 'gloves'] },
  { title: 'Украшения', kinds: ['ring', 'amulet'] },
  { title: 'Жезлы и посохи', kinds: ['wand', 'physWand', 'staff'] },
  { title: 'Луки и самострелы', kinds: ['bow', 'crossbow'] },
  { title: 'Кинжалы', kinds: ['dagger'] },
  { title: 'Двуручное', kinds: ['sword'] },
].map(group => ({ title: group.title, items: items.filter(item => group.kinds.includes(item.kind)) }));

// The category of the open base is always unfolded; others stay as the visitor left them.
const opened = ref(new Set<string>());

watch(() => props.current, (name) => {
  const group = groups.find(entry => entry.items.some(item => item.base === name));
  if (group) opened.value.add(group.title);
}, { immediate: true });

function toggle(title: string) {
  if (opened.value.delete(title) === false) opened.value.add(title);
}

function art(base: string) {
  return import.meta.env.BASE_URL + 'magic-bases/' + base.replaceAll(' ', '_') + '.webp';
}

function change(event: Event) {
  if (event.target instanceof HTMLSelectElement) emit('choose', event.target.value);
}
</script>

<style scoped>
nav { grid-area:1 / 1; min-height:0; overflow:auto; scrollbar-width:thin; padding:18px 12px; background:var(--canvas); border-right:1px solid var(--stroke); color:var(--text) }
label { display:none }
label span { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.1em; margin:0 0 8px 9px }
div.group + div.group { margin-top:2px }
.category span { flex:1 }
.category small { margin:0 }
.category svg { width:16px; height:16px; flex:none; color:var(--muted); transition:transform .15s }
.category[aria-expanded=true] svg { transform:rotate(180deg) }
.bases { margin:2px 0 8px 12px; padding-left:6px; border-left:1px solid var(--stroke) }
button,select { font:inherit; color:inherit; text-align:left; width:100%; background:transparent; border:1px solid transparent; border-radius:12px; padding:9px; display:flex; align-items:center; gap:10px; cursor:pointer }
button:hover { background:var(--panel-raised) }
button[aria-pressed=true],select { background:var(--accent-wash) }
.general { margin-bottom:16px }
.general svg { width:36px; height:22px; flex:none; color:#ffd398 }
img { width:36px; height:42px; object-fit:contain; flex:none; color:#ffd398 }
span { font-weight:600; line-height:1.35 }
small { display:block; margin-top:3px; font-weight:400; color:var(--muted); font-size:12px }
@media(max-width:1279px) {
  nav { padding:12px 16px 0; border:0; background:none; overflow:visible }
  .group,.general { display:none }
  label { display:block }
  select { margin-top:6px; min-width:0; font-size:16px }
}
</style>
