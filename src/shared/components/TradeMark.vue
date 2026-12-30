<template>
  <ArrowUpRight class="trade-mark" aria-hidden="true" />
</template>

<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next';
</script>

<style scoped>
/* The one sign of a link that leads to the PoE trade site. The golden arrow means nothing else. */
.trade-mark { color: var(--trade); flex: none; inline-size: 1.15em; block-size: 1.15em; margin-inline-start: .3em; vertical-align: -.12em; }
</style>
