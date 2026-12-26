<template>
  <button type="button" title="Скопировать ссылку, чтобы поделиться с другом" @click="copy">
    <Link :size="14" aria-hidden="true" /><span aria-live="polite">{{ label }}</span>
  </button>
</template>

<script setup lang="ts">
import { Link } from 'lucide-vue-next';
import { ref, watch } from 'vue';

const props = defineProps<{ url: string }>();
const idle = 'Поделиться';
const label = ref(idle);
let timer = 0;

watch(() => props.url, () => {
  label.value = idle;
});

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.url);
    label.value = 'Ссылка скопирована';
  } catch {
    label.value = 'Не удалось скопировать';
  }

  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    label.value = idle;
  }, 2000);
}
</script>

<style scoped>
button { flex: none; display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border: 1px solid var(--stroke); border-radius: 16px; background: var(--panel); color: var(--text); font-size: 12px; cursor: pointer; }
button:hover { background: var(--panel-raised); }
</style>
