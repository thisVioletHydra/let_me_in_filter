<template>
  <span class="gear-art" :class="{ unique: row.rarity === 'UNIQUE' }" aria-hidden="true">
    <img v-if="src && !failed" :src="src" alt="" @error="failed = true">
    <component :is="glyph" v-else :size="20" />
  </span>
</template>

<script setup lang="ts">
import type { Row } from './budget.ts';

import { Gem, Hand, Shirt, Shield, Swords, Footprints, CircleDot } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { iconPayload, localArt } from '#shared/catalog/unique-art.ts';

import book from '#shared/data/uniques.json';

const props = defineProps<{ row: Row }>();
const failed = ref(false);
const src = computed(() => {
  const found = props.row.rarity === 'UNIQUE' ? book.items.find(item => item.name === props.row.name && item.base === props.row.base) : undefined;
  const art = found && iconPayload(found.icon).f;

  return art ? localArt(art) : undefined;
});
const glyph = computed(() => {
  const slot = props.row.slots[0]?.toLowerCase() ?? '';

  if (/ring|amulet/u.test(slot)) return CircleDot;

  if (/weapon/u.test(slot)) return Swords;

  if (/glove/u.test(slot)) return Hand;

  if (/boot/u.test(slot)) return Footprints;

  if (/body|belt/u.test(slot)) return Shirt;

  if (/helmet|shield/u.test(slot)) return Shield;

  return Gem;
});
</script>

<style scoped>
.gear-art { display: grid; place-items: center; width: 36px; height: 36px; flex: none; overflow: hidden; background: var(--well); border: 1px solid var(--line); border-radius: 9px; color: var(--muted); }
.gear-art.unique { color: var(--gold); }
.gear-art img { display: block; width: 100%; height: 100%; max-width: 100%; max-height: 100%; min-width: 0; min-height: 0; object-fit: contain; }
</style>
