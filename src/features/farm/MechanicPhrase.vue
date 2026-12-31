<template>
  <span class="mechanic-phrase">
    <template v-for="(part, index) in parts" :key="index">
      <button v-if="part.term?.kind === 'node'" class="game-term talent" type="button"
        :aria-label="(english ? 'Copy ' : 'Скопировать ') + part.text" :title="english ? part.text : part.term.ru || part.text"
        @click="copy(part.text)">
        <img :src="asset(part.term.asset)" alt="" loading="lazy" draggable="false">
        <span lang="en">{{ part.text }}</span><Check v-if="copied === part.text" :size="12" aria-hidden="true" />
      </button>
      <span v-else-if="part.term?.kind === 'unique'" class="game-term unique" :data-peek="part.text" data-peek-unique><img :src="asset(part.term.asset)" alt="" loading="lazy" draggable="false">{{ part.text }}</span>
      <span v-else-if="part.term" class="game-term entity"><img :src="asset(part.term.asset)" alt="" loading="lazy" draggable="false">{{ part.text }}</span>
      <ItemText v-else :text="part.text" />
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { Check } from 'lucide-vue-next';

import { english } from '#i18n/locale.ts';
import ItemText from '#shared/components/ItemText.vue';
import { asset, splitTerms } from './mechanic-visuals.ts';

const props = defineProps<{ text: string }>();
const parts = computed(() => splitTerms(props.text));
const copied = ref('');

async function copy(name: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(name);
    copied.value = name;
  } catch {
    copied.value = '';
  }
}
</script>

<style scoped>
.mechanic-phrase { min-width:0; }
.game-term { display:inline; font:inherit; color:inherit; white-space:normal; }
.game-term img { display:inline-block; width:1.6em; height:1.6em; object-fit:contain; vertical-align:-.46em; margin-inline-end:.25em; }
.talent { padding:0; border:0; border-radius:3px; background:none; color:var(--accent); font-weight:650; cursor:pointer; text-align:left; }
.talent:hover { text-decoration:underline; text-underline-offset:3px; }
.talent:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.talent svg { vertical-align:-.13em; margin-inline-start:3px; }
.entity { color:var(--text); font-weight:600; }
.unique { color:#f3e3c8; cursor:help; }
</style>
