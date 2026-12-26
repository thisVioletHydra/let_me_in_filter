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
      <h3>{{ group.title }}</h3>
      <button v-for="item in group.items" :key="item.base" :aria-pressed="current === item.base" :title="item.ru" @click="emit('choose', item.base)">
        <img draggable="false" :src="art(item.base)" alt="">
        <span>{{ item.base }}<small>{{ item.level }}+ · {{ item.hint }}</small></span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { LayoutList } from 'lucide-vue-next';

import { targets } from '../../studio/crafting/targets.ts';

import bases from '../../data/magic-bases.json';
import { physBases } from '../../data/craft-trees.ts';

defineProps<{ current: string }>();
const emit = defineEmits<{ choose: [name: string] }>();
const items = [
  ...bases.map(item => ({ ...item, hint: item.focus ? item.target : 'Продажа базы' })),
  { base: 'Elegant Crossbow', ru: 'Изящный самострел', kind: 'crossbow', level: 75, hint: 'Дерево: скорость атаки и физический урон' },
  ...physBases.filter(row => !bases.some(item => item.base === row.base)),
  ...targets.filter(row => !bases.some(item => item.base === row.base)).map(item => ({ ...item, hint: item.input.RU })),
];
const groups = [
  { title: 'Броня', kinds: ['boots', 'gloves', 'helm'] },
  { title: 'Украшения', kinds: ['ring', 'amulet'] },
  { title: 'Оружие', kinds: ['wand', 'physWand', 'staff', 'crossbow', 'bow', 'dagger', 'sword'] },
].map(group => ({ title: group.title, items: items.filter(item => group.kinds.includes(item.kind)) }));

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
h3,label span { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.1em; margin:0 0 8px 9px }
.group + .group { margin-top:20px }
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
