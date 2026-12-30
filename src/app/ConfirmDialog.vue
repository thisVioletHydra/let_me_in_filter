<template>
  <dialog ref="confirmDialog" aria-labelledby="confirm-text">
    <form method="dialog">
      <p id="confirm-text">
        {{ confirmText }}
      </p>
      <div class="dialog-actions">
        <button class="button" value="cancel" autofocus>
          Отмена
        </button>
        <button class="button primary" value="confirm">
          Продолжить
        </button>
      </div>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';

const confirmDialog = useTemplateRef<HTMLDialogElement>('confirmDialog');
const confirmText = ref('');

function confirmAction(text: string): Promise<boolean> {
  const dialog = confirmDialog.value;
  if (dialog === null || dialog.open)
    return Promise.resolve(false);

  confirmText.value = text;
  dialog.returnValue = '';

  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
    dialog.showModal();
  });
}

defineExpose({ ask: confirmAction });
</script>
