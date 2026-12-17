<template>
  <dialog ref="reportDialog" class="card syntax-report" aria-labelledby="syntax-title">
    <div class="card-top">
      <div>
        <h2 id="syntax-title">
          Проверка синтаксиса PoE 2
        </h2>
      </div>
      <button class="text-button" @click="close">
        Закрыть
      </button>
    </div>
    <div class="syntax-body">
      <p :class="{ 'syntax-failure': syntaxErrors }">
        {{ syntaxErrors ? `Ошибок: ${syntaxErrors}. Сохранение и экспорт заблокированы.` : 'Ошибок синтаксиса не найдено.' }}
        {{ syntaxWarnings ? `Предупреждений: ${syntaxWarnings}.` : '' }}
      </p>
      <ol v-if="syntaxIssues.length" class="syntax-list">
        <li v-for="(issue, index) in syntaxIssues" :key="`${issue.line}:${index}`">
          <button :class="`syntax-${issue.severity}`" @click="emit('select', issue.rule)">
            {{ issue.severity === 'error' ? 'Ошибка' : 'Предупреждение' }} · строка {{ issue.line }}
          </button>
          <span>{{ issue.message }}</span>
          <code v-if="issue.input">{{ issue.input }}</code>
        </li>
      </ol>
    </div>
  </dialog>
</template>

<script setup lang="ts">
  import type { Issue } from '#filter/validate';

  import { computed, useTemplateRef } from 'vue';

  const props = defineProps<{ syntaxIssues: Issue[], syntaxErrors: number }>();
  const emit = defineEmits<{ select: [rule: number] }>();
  const reportDialog = useTemplateRef<HTMLDialogElement>('reportDialog');
  const syntaxWarnings = computed(() => props.syntaxIssues.length - props.syntaxErrors);

  function open(): void {
    const dialog = reportDialog.value;
    if (dialog?.open === false)
      dialog.showModal();
  }

  function close(): void {
    reportDialog.value?.close();
  }

  defineExpose({ open, close });
</script>
