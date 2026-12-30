<template>
  <div v-show="toasts.length" ref="toastLayer" class="toast-layer" popover="manual" aria-label="Уведомления">
    <article v-for="toast in toasts" :key="toast.id" class="toast" :class="`toast-${toast.kind}`">
      <div>
        <p :role="toast.kind === 'error' ? 'alert' : 'status'">
          {{ toast.text }}
        </p>
        <button v-if="toast.report" type="button" class="text-button" @click="emit('report')">
          Открыть отчёт
        </button>
        <button v-if="toast.copy" type="button" class="text-button" @click="copyText(toast.id, toast.copy)">
          {{ copiedId === toast.id ? 'Версия скопирована' : 'Скопировать версию' }}
        </button>
      </div>
      <button type="button" class="clear toast-close" aria-label="Закрыть уведомление" @click="dismissToast(toast.id)">
        ×
      </button>
    </article>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';

const emit = defineEmits<{ report: [] }>();

const toastLayer = ref<HTMLElement>();
const toasts = ref<{ id: number, kind: 'success' | 'error' | 'warning', text: string, report: boolean, copy?: string }[]>([]);
const copiedId = ref<number>();
const toastTimers = new Map<number, number>();
let nextToastId = 0;

function dismissToast(id: number): void {
  const timer = toastTimers.get(id);
  if (timer !== undefined)
    window.clearTimeout(timer);

  toastTimers.delete(id);
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function notify(kind: 'success' | 'error' | 'warning', text: string, report = false, copy?: string): void {
  const duplicate = toasts.value.find((toast) => toast.kind === kind && toast.text === text);
  if (duplicate)
    dismissToast(duplicate.id);

  if (toasts.value.length >= 4)
    dismissToast(toasts.value[0].id);

  nextToastId += 1;
  const id = nextToastId;
  toasts.value.push({ id, kind, text, report, copy });
  // A toast with something to copy waits for the person, who is busy pasting on another site.
  if (copy === undefined)
    toastTimers.set(id, window.setTimeout(() => dismissToast(id), kind === 'success' ? 4800 : 9000));
}

async function copyText(id: number, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    copiedId.value = id;
  } catch {
    notify('error', 'Не удалось скопировать версию. Перепиши её из уведомления.');
  }
}

watch(() => toasts.value.length, (count) => {
  const layer = toastLayer.value;
  if (layer === undefined || typeof layer.showPopover !== 'function')
    return;

  const open = layer.matches(':popover-open');
  if (count > 0 && !open)
    layer.showPopover();

  if (count === 0 && open)
    layer.hidePopover();
}, { flush: 'post' });

onBeforeUnmount(() => {
  for (const timer of toastTimers.values())
    window.clearTimeout(timer);
});

defineExpose({ notify });
</script>
