<template>
  <template v-if="text === undefined">Чистый доход не подтверждён</template>
  <template v-else>{{ before }}<img v-if="icon && after !== undefined" :src="icon" alt="Divine Orb" title="Divine Orb" draggable="false">{{ after }}</template>
</template>

<script setup lang="ts">
import { computed } from 'vue';

// «≈ 42 Div/час» with the currency drawn as its icon.
const props = defineProps<{ text?: string, icon?: string }>();
const parts = computed(() => (props.icon ? props.text?.split('Div') : [props.text]) ?? []);
const before = computed(() => parts.value[0]);
const after = computed(() => parts.value[1]);
</script>

<style scoped>
img { width:1.35em; height:1.35em; margin-left:.15em; object-fit:contain; vertical-align:-.3em }
</style>
