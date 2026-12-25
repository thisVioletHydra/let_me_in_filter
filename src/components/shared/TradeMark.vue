<template>
  <ExternalLink class="trade-mark" aria-hidden="true" />
</template>

<script setup lang="ts">
import { ExternalLink } from 'lucide-vue-next';
</script>

<style scoped>
/* The one sign of a link that leads to the trade site, at the size of its text. */
.trade-mark { flex: none; inline-size: .95em; block-size: .95em; margin-inline-start: .3em; vertical-align: -.12em; }
</style>
