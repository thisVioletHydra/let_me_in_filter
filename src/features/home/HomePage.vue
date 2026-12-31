<template>
  <section class="home" aria-labelledby="home-title">
    <Gem :size="44" />
    <h1 id="home-title">Loot Studio</h1>
    <p>Лут-фильтр для Path of Exile 2 с допами: цены, крафт, таблички, камни и стратегии фарма.</p>
    <div class="actions">
      <button type="button" class="button primary" @click="emit('back')"><LayoutGrid :size="18" aria-hidden="true" />{{ label('Открыть каталог', 'Open catalog') }}</button>
      <div class="secondary">
        <RouterLink class="button route" to="/build-cost"><Calculator :size="18" aria-hidden="true" />{{ label('Оценить билд', 'Estimate build') }}</RouterLink>
        <RouterLink class="button route" to="/craft"><Hammer :size="18" aria-hidden="true" />{{ label('Подобрать крафт', 'Find a craft') }}</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Calculator, Gem, Hammer, LayoutGrid } from 'lucide-vue-next';
import { RouterLink } from 'vue-router';
import { english } from '#i18n/locale.ts';

const emit = defineEmits<{ back: [] }>();
const label = (ru: string, en: string) => english ? en : ru;
</script>

<style scoped>
.home { grid-area: 2 / 2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-width: 0; min-height: 0; overflow: auto; padding: 24px; background: var(--well); text-align: center; }
.home > svg { flex-shrink: 0; color: var(--accent); }
.home h1 { margin: 0; font-size: 40px; letter-spacing: -1px; }
.home p { max-width: 420px; margin: 0; color: var(--muted); font-size: 16px; line-height: 1.55; }
.actions { display: grid; justify-items: center; gap: 10px; width: 100%; max-width: 420px; margin-top: 10px; }
.actions .button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; box-sizing: border-box; text-decoration: none; }
.actions .primary { padding-inline: 32px; font-size: 14px; }
.secondary { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%; }
.secondary .route { color: var(--text); border: 1px solid var(--stroke); background: var(--panel); padding: 8px 10px; font-size: 14px; line-height: 1.25; }
.secondary .route:hover { border-color: var(--accent); }
.secondary svg { color: var(--accent); flex: none; }
@media (max-width: 800px) {
  .home { grid-area: 2 / 1; padding: 18px; }
  .actions .primary { width: 100%; }
}
</style>
