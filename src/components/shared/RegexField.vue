<template>
  <div class="regex-field" :class="{ compact }">
    <code v-if="!compact">{{ value }}</code>
    <button type="button" :title="label" :aria-label="label" @click="copy">
      <component :is="status === 'done' ? Check : status === 'error' ? AlertCircle : compact ? Search : Copy" :size="16" />
      <b v-if="compact && caption">{{ caption }}</b>
    </button>
    <span role="status">{{ status === 'idle' ? '' : label }}</span>
  </div>
</template>

<script setup lang="ts">
import { AlertCircle, Check, Copy, Search } from 'lucide-vue-next';
import { computed, onBeforeUnmount, ref, watch } from 'vue';

// Compact: only the button, for screens where the query itself is noise.
const { value, compact, caption } = defineProps<{ value: string, compact?: boolean, caption?: string }>();
const status = ref<'idle' | 'done' | 'error'>('idle');
const label = computed(() => {
  if (status.value === 'done') return 'Скопировано';

  if (status.value === 'error') return 'Нет доступа к буферу обмена';

  return 'Скопировать для поиска в тайнике ' + value;
});
let timer: ReturnType<typeof setTimeout> | undefined;

function reset() {
  clearTimeout(timer);
  status.value = 'idle';
}

watch(() => value, reset);
onBeforeUnmount(reset);

async function copy() {
  const text = value;
  reset();

  try {
    await navigator.clipboard.writeText(text);
    if (text !== value) return;

    status.value = 'done';
  } catch {
    status.value = 'error';
  }

  timer = setTimeout(reset, 1800);
}
</script>

<style scoped>
.regex-field { display:flex; align-items:center; box-sizing:border-box; width:100%; min-width:0; gap:6px; padding:3px 4px 3px 11px; background:#10192a; border:1px solid #35455f; border-radius:10px; text-align:left; user-select:none; -webkit-user-select:none }
code { flex:1; min-width:0; font:13px/1.45 ui-monospace,monospace; overflow-wrap:anywhere; color:#c4daf7; pointer-events:none }
button { display:grid; place-items:center; width:32px; height:32px; flex:none; border:0; border-radius:7px; cursor:pointer; background:#253650; color:#bdd9ff }
button:hover { background:#354e70; color:white }
button:focus-visible { outline:2px solid #92c4ff }
span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%) }
.compact { display:inline-flex; width:auto; padding:0; background:none; border:0 }
.compact button { display:flex; align-items:center; justify-content:center; gap:8px; width:auto; min-width:40px; height:40px; padding:0 12px; border-radius:999px; font:600 13px inherit; font-family:inherit }
.compact b { font-weight:600 }
</style>
