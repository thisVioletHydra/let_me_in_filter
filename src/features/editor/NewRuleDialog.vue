<template>
  <Teleport to="body">
    <dialog ref="dialog" class="new-rule-dialog" aria-labelledby="new-rule-title" @close="submitting = false">
      <form @submit.prevent="submit">
        <h2 id="new-rule-title">Создать своё правило</h2>
        <p>Выбери, к какому предмету применяется правило и как фильтр должен его обработать.</p>
        <label for="rule-base">База предмета (BaseType на английском)</label>
        <p class="help">Не имя уникального предмета, а его базовый тип.</p>
        <input id="rule-base" ref="baseInput" v-model="base" type="search" autocomplete="off" placeholder="Например, Utility Belt" required @input="error = ''">
        <div v-if="!exact && suggestions.length" class="base-suggestions" role="group" aria-label="Подходящие предметы">
          <button v-for="suggestion in suggestions" :key="suggestion" type="button" @click="base = suggestion; error = ''">{{ suggestion }}</button>
        </div>
        <p v-if="base && !exact && !suggestions.length" class="help">Название не найдено. Введи точное английское имя предмета.</p>
        <p v-else-if="exact" class="valid"><Check :size="16" aria-hidden="true" />{{ exact }}</p>
        <p v-if="existingCount > 0" class="existing-base"><span>Правил для этой базы уже есть:</span> {{ existingCount }}. <span>Новое будет проверено первым.</span></p>
        <fieldset>
          <legend>Действие правила</legend>
          <label class="visibility"><input v-model="visibility" type="radio" value="Show"> <span><strong>Показывать</strong><small>Предмет будет виден в игре.</small></span></label>
          <label class="visibility"><input v-model="visibility" type="radio" value="Hide"> <span><strong>Скрывать</strong><small>Предмет будет скрыт в игре.</small></span></label>
        </fieldset>
        <label for="rule-title">Имя правила (необязательно)</label>
        <input id="rule-title" v-model="name" maxlength="80" type="text" placeholder="Например, мои базы для крафта" @input="error = ''">
        <div class="position-note">
          <strong>Приоритет: первое правило</strong>
          <p>Новое правило ставится выше остальных. Игра применит его прежде других совпадений. Изменения останутся в черновике; фильтр в игре не изменится до сохранения или скачивания.</p>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="dialog-actions">
          <button type="button" class="button" @click="dialog?.close()">Отмена</button>
          <button type="submit" class="button primary" :disabled="!exact || !validRuleTitle(name) || submitting">Создать правило</button>
        </div>
      </form>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import type { NewRuleInput } from './new-rule.ts';
import type { Rule } from '#filter/core/studio.ts';

import { Check } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { exactRuleBase, rulesForBase, suggestRuleBases, validRuleTitle } from './new-rule.ts';

registerPhrases({
  'Создать своё правило': 'Create a custom rule',
  'Выбери, к какому предмету применяется правило и как фильтр должен его обработать.': 'Choose the item and how the filter should handle it.',
  'База предмета (BaseType на английском)': 'Item base (English BaseType)',
  'Не имя уникального предмета, а его базовый тип.': 'Use the base type, not the name of a unique item.',
  'Правил для этой базы уже есть:': 'Existing rules for this base:',
  'Новое будет проверено первым.': 'The new rule will be evaluated first.',
  'Например, Utility Belt': 'For example, Utility Belt',
  'Подходящие предметы': 'Matching items',
  'Название не найдено. Введи точное английское имя предмета.': 'No match. Enter the exact English item name.',
  'Предмет будет виден в игре.': 'The item will be visible in game.',
  'Предмет будет скрыт в игре.': 'The item will be hidden in game.',
  'Имя правила (необязательно)': 'Rule name (optional)',
  'Например, мои базы для крафта': 'For example, my crafting bases',
  'Приоритет: первое правило': 'Priority: first rule',
  'Новое правило ставится выше остальных. Игра применит его прежде других совпадений. Изменения останутся в черновике; фильтр в игре не изменится до сохранения или скачивания.': 'The new rule goes above all others. It takes precedence over other matches. Changes remain in the draft; the in-game filter is not changed until you save or download it.',
  'Создать правило': 'Create rule',
  'Правило не создано. Проверь предмет или выбери другое имя или действие.': 'Rule not created. Check the item or choose another name or action.',
});

const { create, rules } = defineProps<{ create: (input: NewRuleInput) => boolean, rules: Rule[] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const baseInput = useTemplateRef<HTMLInputElement>('baseInput');
const base = ref('');
const name = ref('');
const visibility = ref<NewRuleInput['visibility']>('Show');
const submitting = ref(false);
const error = ref('');
const exact = computed(() => exactRuleBase(base.value));
const suggestions = computed(() => suggestRuleBases(base.value));
const existingCount = computed(() => exact.value ? rulesForBase(rules, exact.value) : 0);

function open(): void {
  if (!dialog.value || dialog.value.open) return;

  base.value = '';
  name.value = '';
  visibility.value = 'Show';
  submitting.value = false;
  error.value = '';
  dialog.value.showModal();
  void nextTick(() => baseInput.value?.focus());
}

function submit(): void {
  if (!dialog.value?.open || submitting.value || !exact.value) return;

  if (validRuleTitle(name.value) === false) return;

  submitting.value = true;
  if (create({ base: exact.value, visibility: visibility.value, name: name.value })) {
    dialog.value.close();
  } else {
    submitting.value = false;
    error.value = 'Правило не создано. Проверь предмет или выбери другое имя или действие.';
  }
}

defineExpose({ open });
</script>

<style scoped>
.new-rule-dialog { box-sizing: border-box; width: min(460px,calc(100vw - 24px)); max-width: none; max-height: calc(100dvh - 24px); padding: 18px; border: 1px solid var(--line); border-radius: 16px; overflow-y: auto; }
form { display: grid; gap: 8px; min-width: 0; }
h2 { margin: 0; font-size: 19px; }
p, small { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.4; }
label, legend { font-size: 13px; font-weight: 650; }
input:not([type=radio]) { box-sizing: border-box; width: 100%; min-width: 0; min-height: 44px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 9px; background: var(--well); color: var(--text); font: inherit; }
.base-suggestions { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 4px; }
.base-suggestions button { min-height: 44px; text-align: start; overflow-wrap: anywhere; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-raised); color: var(--text); }
.existing-base { padding: 8px; background: var(--well); border-radius: 8px; color: var(--gold); }
.valid { display: flex; align-items: center; gap: 6px; color: var(--success); }
fieldset { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 6px; margin: 4px 0; padding: 8px; border: 1px solid var(--line); border-radius: 10px; }
.visibility { display: flex; align-items: center; gap: 7px; min-height: 58px; padding: 6px; border-radius: 8px; background: var(--well); }
.visibility span { display: grid; gap: 4px; }
.visibility input { accent-color: var(--accent); }
.position-note { padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--accent-wash); }
.position-note strong { font-size: 13px; color: var(--text); }
.position-note p { margin-top: 4px; }
.error { color: var(--danger); }
.dialog-actions { margin: 4px 0 0; }
.dialog-actions button { min-height: 44px; }
@media (max-width: 380px) { fieldset { grid-template-columns: 1fr; } .base-suggestions { grid-template-columns: 1fr; } }
</style>
