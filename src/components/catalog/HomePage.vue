<template>
  <section class="home" aria-labelledby="home-title">
    <Gem :size="44" />
    <h1 id="home-title">Loot Studio</h1>
    <p>Лут-фильтр для Path of Exile 2 с допами: цены, крафт, таблички, камни и стратегии фарма.</p>
    <!-- On phones the menu is hidden, so this is the way out. -->
    <button type="button" class="button" @click="emit('back')">Все предметы</button>
  </section>
</template>

<script setup lang="ts">
import { Gem } from 'lucide-vue-next';

const emit = defineEmits<{ back: [] }>();
</script>

<style scoped>
.home { grid-area: 2 / 2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-width: 0; min-height: 0; overflow: auto; padding: 24px; background: var(--well); text-align: center; }
.home svg { flex-shrink: 0; color: var(--accent); }
.home h1 { margin: 0; font-size: 40px; letter-spacing: -1px; }
.home p { max-width: 420px; margin: 0; color: var(--muted); font-size: 16px; line-height: 1.55; }
.home .button { display: none; }
@media (max-width: 800px) {
  .home { grid-area: 2 / 1; }
  .home .button { display: inline-flex; }
}
</style>
