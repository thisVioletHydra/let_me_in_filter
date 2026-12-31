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
        <button class="button primary" :class="{ 'confirm-delete': destructive }" value="confirm">
          {{ destructive ? 'Удалить правило' : 'Продолжить' }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';

const confirmDialog = useTemplateRef<HTMLDialogElement>('confirmDialog');
const confirmText = ref('');
const destructive = ref(false);

function confirmAction(text: string, deleteRule = false): Promise<boolean> {
  const dialog = confirmDialog.value;
  if (dialog === null || dialog.open)
    return Promise.resolve(false);

  confirmText.value = text;
  destructive.value = deleteRule;
  dialog.returnValue = '';

  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
    dialog.showModal();
  });
}

defineExpose({ ask: confirmAction });
</script>

<style scoped>
.button.confirm-delete { color: #fff; background: #c43843; border-color: #f06972; }
.button.confirm-delete:hover { color: #fff; background: #ad2b36; }
</style>
