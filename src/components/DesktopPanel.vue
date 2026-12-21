<template>
  <button class="button" @click="open">Expedition</button>
  <dialog ref="panel">
    <p>{{ status }}</p>
    <form method="dialog"><button class="button">Закрыть</button></form>
  </dialog>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { ref } from 'vue';

const panel = ref<HTMLDialogElement>();
const status = ref('');

async function open(): Promise<void> {
  panel.value?.showModal();
  status.value = await invoke<string>('diagnostics');
}
</script>
