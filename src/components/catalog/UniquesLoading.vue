<template>
  <section class="uniques uniques-loading" aria-busy="true" aria-live="polite">
    <header class="page-body">
      <div class="title page-head">
        <h1>Уникальные</h1><span>Загрузка каталога…</span>
      </div>
    </header>
    <ul class="placeholder-list" aria-hidden="true">
      <li v-for="n in 12" :key="n" class="placeholder" />
    </ul>
  </section>
</template>

<style scoped>
.placeholder-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(138px, 1fr));
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.placeholder {
  block-size: 150px;
  border-radius: 8px;
  background: linear-gradient(90deg, #1f2a3d 25%, #2a3850 50%, #1f2a3d 75%) 0 0 / 200% 100%;
  animation: shimmer 1.4s linear infinite;
}
@keyframes shimmer {
  to { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .placeholder { animation: none; }
}
</style>
