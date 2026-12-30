<template>
  <div>
    <div class="term">{{ label }}<code>{{ text }}</code></div>
    <button :aria-label="'Скопировать ' + text" @click="copy">Копировать</button>
    <span role="status">{{ status }}</span>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{ label: string, text: string }>();
const status = ref('');

watch(() => props.text, () => { status.value = ''; });

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.text);
    status.value = 'Скопировано';
  } catch {
    status.value = 'Выдели текст и скопируй вручную.';
  }
}
</script>

<style scoped>
div:not(.term) { display:flex; align-items:end; gap:4px 10px; flex-wrap:wrap; margin:12px 0 }
.term { flex:1 1 260px; min-width:0; font-size:14px; color:var(--muted) }
code,button { box-sizing:border-box; padding:9px; border:1px solid var(--stroke); border-radius:7px; font:inherit }
code { display:block; user-select:all; overflow-wrap:anywhere; width:100%; margin-top:4px; color:white; background:var(--well); font-size:16px }
button { color:#cce0ff; background:var(--panel-raised); cursor:pointer }
span { width:100%; color:#a3dfc9; font-size:14px }
</style>
