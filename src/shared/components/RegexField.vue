<template>
  <div class="regex-field" :class="{ compact: compact || tag, done: status === 'done' }">
    <code v-if="!compact && !tag">{{ value }}</code>
    <button type="button" :title="label" :aria-label="label" @click="copy">
      <component :is="status === 'done' ? Check : status === 'error' ? AlertCircle : compact ? Search : Copy" :size="16" />
      <template v-if="tag">{{ status === 'done' ? 'Скопировано' : tag }}</template>
    </button>
    <span role="status">{{ status === 'idle' ? '' : label }}</span>
  </div>
</template>

<script setup lang="ts">
import { AlertCircle, Check, Copy, Search } from 'lucide-vue-next';
import { computed, onBeforeUnmount, ref, watch } from 'vue';

// Compact or tagged: only the button, for screens where the query itself is noise.
const { value, compact, tag } = defineProps<{ value: string, compact?: boolean, tag?: string }>();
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
.regex-field { display:flex; align-items:center; box-sizing:border-box; width:100%; min-width:0; gap:6px; padding:3px 4px 3px 11px; background:var(--card); border:1px solid var(--stroke); border-radius:10px; text-align:left; user-select:none; -webkit-user-select:none }
code { flex:1; min-width:0; font:13px/1.45 ui-monospace,monospace; overflow-wrap:anywhere; color:#c4daf7; pointer-events:none }
button { display:grid; place-items:center; width:32px; height:32px; flex:none; border:0; border-radius:7px; cursor:pointer; background:var(--panel-raised); color:#bdd9ff }
button:hover { background:var(--panel-raised); color:white }
button:focus-visible { outline:2px solid var(--accent) }
span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%) }
.compact { display:inline-flex; width:auto; padding:0; background:none; border:0 }
.compact button { display:flex; align-items:center; justify-content:center; gap:6px; width:auto; min-width:40px; height:40px; padding:0 14px; border-radius:999px; font-family:inherit; font-size:13px; font-weight:600 }
.compact.done button { background:#2f6b4a; color:white }
</style>
