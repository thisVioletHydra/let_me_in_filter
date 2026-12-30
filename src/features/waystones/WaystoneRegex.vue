<template>
  <section class="waystones page-body" aria-labelledby="waystones-title">
    <header class="page-head">
      <h1 id="waystones-title">Путевые камни</h1>
      <button @click="emit('back')">← Все предметы</button>
    </header>
    <p>Отметь, что твой билд не переносит. Регулярка подсветит в тайнике только камни без этих свойств.</p>
    <div v-if="picked.size" class="copy">
      <RegexField v-if="query.EN.length <= searchLimit" :value="query.EN" tag="Скопировать регексп для английского клиента" />
      <RegexField v-if="query.RU.length <= searchLimit" :value="query.RU" tag="Скопировать регексп для русского клиента" />
      <p v-if="tooLong" role="alert">Отмечено слишком много: в поиск игры влезает {{ searchLimit }} символов. Убери пару свойств.</p>
    </div>
    <template v-for="group in groups" :key="group.title">
      <h2>{{ group.title }}</h2>
      <ul>
        <li v-for="mod in group.mods" :key="mod.id">
          <label :class="{ on: picked.has(mod.id) }">
            <input type="checkbox" :checked="picked.has(mod.id)" @change="toggle(mod.id)">
            <span><ModTerm :en="mod.en" :ru="mod.ru" /></span>
          </label>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from './data/waystone-mods.json';
import { useStoredSet } from '../../shared/studio/use-stored-set.ts';
import { searchLimit, waystoneRegex } from './waystone-regex.ts';
import ModTerm from '../../shared/components/ModTerm.vue';
import RegexField from '../../shared/components/RegexField.vue';

const emit = defineEmits<{ back: [] }>();
const { picked, toggle } = useStoredSet('loot.waystone-avoid', data.default);
const query = computed(() => ({ EN: waystoneRegex(picked.value, 'EN'), RU: waystoneRegex(picked.value, 'RU') }));
const tooLong = computed(() => query.value.EN.length > searchLimit || query.value.RU.length > searchLimit);
const groups = [...new Set(data.mods.map(mod => mod.group))]
  .map(title => ({ title, mods: data.mods.filter(mod => mod.group === title) }));
</script>

<style scoped src="../../shared/styles/checklist.css"></style>
