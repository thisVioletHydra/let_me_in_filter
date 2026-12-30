<template>
  <section class="campaign page-body" aria-labelledby="campaign-title">
    <header class="page-head">
      <h1 id="campaign-title">Награды кампании</h1>
      <small>{{ done }} из {{ total }}</small>
      <button @click="emit('back')">← Все предметы</button>
    </header>
    <p>Постоянные бонусы персонажа. Отмечай взятые, чтобы не пройти мимо. Галочки хранятся в этом браузере.</p>
    <button v-if="done" class="reset" @click="clear">Новый персонаж</button>
    <template v-for="act in data.acts" :key="act.title">
      <h2>{{ act.title }}</h2>
      <ul>
        <li v-for="reward in act.rewards" :key="reward.id">
          <label :class="{ on: picked.has(reward.id), taken: picked.has(reward.id) }">
            <input type="checkbox" :checked="picked.has(reward.id)" @change="toggle(reward.id)">
            <span>
              <template v-for="(option, index) in reward.options" :key="option.en">
                <em v-if="index"> или </em><ModTerm :en="option.en" :ru="option.ru" />
              </template>
              <small>{{ reward.where }}</small>
            </span>
          </label>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from './data/campaign-rewards.json';
import { useStoredSet } from '../../shared/studio/use-stored-set.ts';
import ModTerm from '../../shared/components/ModTerm.vue';

const emit = defineEmits<{ back: [] }>();
const { picked, toggle, clear } = useStoredSet('loot.campaign-rewards', []);
const ids = data.acts.flatMap(act => act.rewards.map(reward => reward.id));
const total = ids.length;
const done = computed(() => ids.filter(id => picked.value.has(id)).length);
</script>

<style scoped src="../../shared/styles/checklist.css"></style>
