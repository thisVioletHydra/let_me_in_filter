<template>
  <section class="uniques uniques-error" role="alert">
    <header>
      <div class="title">
        <h1>Уникальные</h1><span>Каталог не загрузился</span>
      </div>
    </header>
    <p class="error-text">Сайт обновился, а эта вкладка открыта со старой версией. Перезагрузи страницу, чтобы получить свежий каталог.</p>
    <button class="button primary" @click="reload">Перезагрузить страницу</button>
  </section>
</template>

<script setup lang="ts">
function reload(): void {
  window.location.reload();
}
</script>

<style scoped>
.error-text { color: var(--muted); margin: 12px 0; }
</style>
