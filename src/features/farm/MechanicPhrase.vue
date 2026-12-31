<template>
  <span class="mechanic-phrase">
    <template v-for="(part, index) in parts" :key="index">
      <TalentCard v-if="part.term?.kind === 'node'" :name="part.text" :term="part.term" :context="text" />
      <span v-else-if="part.term?.kind === 'unique'" class="game-term unique" :data-peek="part.text" data-peek-unique><img :src="asset(part.term.asset)" alt="" loading="lazy" draggable="false">{{ part.text }}</span>
      <span v-else-if="part.term" class="game-term entity"><img :src="asset(part.term.asset)" alt="" loading="lazy" draggable="false">{{ part.text }}</span>
      <ItemText v-else :text="part.text" />
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { asset, splitTerms } from './mechanic-visuals.ts';

import ItemText from '#shared/components/ItemText.vue';
import TalentCard from './TalentCard.vue';

const props = defineProps<{ text: string }>();
const parts = computed(() => splitTerms(props.text));
</script>

<style scoped>
.mechanic-phrase { min-width:0; }
.game-term { display:inline; font:inherit; color:inherit; white-space:normal; }
.game-term img { display:inline-block; width:1.6em; height:1.6em; object-fit:contain; vertical-align:-.43em; margin-inline-end:.38em; border-radius:3px; }
.entity { color:#e8bc8f; font-weight:650; }
.unique { color:#f3e3c8; cursor:help; }
</style>
