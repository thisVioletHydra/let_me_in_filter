import type { Ref } from 'vue';
import type { FilterDocument, Rule } from '#filter/core/studio';
import type { useRuleLibrary } from '../../shared/studio/use-rule-library.ts';
import type { Notify } from '../../shared/studio/use-studio-document.ts';

import { computed, ref } from 'vue';
import { command, conditions, groupOf, rulePool, setCommand, setConditions } from '#filter/core/studio';
import { colorFields, rgb } from '../../shared/studio/studio-look.ts';

type RuleActionsOptions = {
  draft: Ref<FilterDocument>,
  library: ReturnType<typeof useRuleLibrary>,
  notify: Notify,
  confirmAction: (text: string) => Promise<boolean>,
};

export function useRuleActions({ draft, library, notify, confirmAction }: RuleActionsOptions) {
  const { bases, itemName, mobilePane, selected, selectedIndex, selectGroup, selectRule } = library;

  const conditionKey = ref('ItemLevel');
  const conditionOperator = ref('>=');
  const conditionValue = ref(80);

  const fontSize = computed(() => selected.value ? Number(command(selected.value, 'SetFontSize')) || 32 : 32);
  const beam = computed(() => selected.value ? command(selected.value, 'PlayEffect').split(/\s+/u) : []);
  const minimap = computed(() => selected.value ? command(selected.value, 'MinimapIcon').split(/\s+/u) : []);
  const soundCommand = computed(() => selected.value && command(selected.value, 'PlayAlertSoundPositional')
    ? 'PlayAlertSoundPositional'
    : 'PlayAlertSound');
  const sound = computed(() => selected.value ? command(selected.value, soundCommand.value).split(/\s+/u) : []);

  function setGameSound(id: string): void {
    const rule = selected.value;
    if (rule === undefined)
      return;

    const key = soundCommand.value;
    setCommand(rule, 'CustomAlertSound', '');
    setCommand(rule, 'CustomAlertSoundOptional', '');
    setCommand(rule, key === 'PlayAlertSound' ? 'PlayAlertSoundPositional' : 'PlayAlertSound', '');
    setCommand(rule, key, id === '' ? 'None' : `${id} ${sound.value[1] || '100'}`);
  }

  function addRule(): void {
    const id = Math.max(0, ...draft.value.rules.map((rule) => rule.id)) + 1;
    const rule: Rule = {
      id,
      header: 'Show # Пользовательское правило',
      enabled: true,
      lines: ['BaseType == "Divine Orb"', 'SetFontSize 36', 'SetBorderColor 225 180 84 255'],
    };
    draft.value.rules.unshift(rule);
    selectGroup('Все правила');
    selectRule(rule);
  }

  async function copyToGroup(): Promise<void> {
    const rule = selected.value;
    if (rule === undefined)
      return;

    const targets = draft.value.rules.filter((entry) => entry.id !== rule.id && groupOf(entry) === groupOf(rule) && rulePool(entry) === rulePool(rule));
    if (targets.length === 0 || await confirmAction(`Применить оформление ещё к ${targets.length} правилам группы «${groupOf(rule)}»?`) === false)
      return;

    const actions = [...colorFields.map((field) => field.key), 'SetFontSize', 'PlayEffect', 'MinimapIcon', 'PlayAlertSound'];

    for (const target of targets) {
      for (const key of actions) setCommand(target, key, command(rule, key));
    }

    notify('success', `Оформление применено к группе «${groupOf(rule)}».`);
  }

  function splitItem(): void {
    const rule = selected.value;
    const name = itemName.value;
    const match = /^==\s+(?:"[^"]+"\s*)+$/u.test(rule ? command(rule, 'BaseType') : '');
    const canSplit = match && bases.value.length >= 2 && bases.value.includes(name);
    if (rule === undefined || canSplit === false)
      return;

    const id = Math.max(0, ...draft.value.rules.map((entry) => entry.id)) + 1;
    const copy = { ...rule, id, lines: [...rule.lines] };
    setCommand(copy, 'BaseType', `== "${name}"`);
    setCommand(rule, 'BaseType', `== ${bases.value.filter((base) => base !== name).map((base) => `"${base}"`).join(' ')}`);
    draft.value.rules.splice(selectedIndex.value, 0, copy);
    selectRule(copy, name);
  }

  function duplicate(): void {
    const rule = selected.value;
    if (rule === undefined)
      return;

    const id = Math.max(0, ...draft.value.rules.map((entry) => entry.id)) + 1;
    const copy = { ...rule, id, lines: [...rule.lines] };
    draft.value.rules.splice(selectedIndex.value, 0, copy);
    selectRule(copy);
  }

  function move(direction: number): void {
    const index = selectedIndex.value;
    const rule = selected.value;
    if (rule === undefined || index + direction < 0 || index + direction >= draft.value.rules.length)
      return;

    draft.value.rules.splice(index, 1);
    draft.value.rules.splice(index + direction, 0, rule);
  }

  async function removeRule(): Promise<void> {
    const previous = selectedIndex.value;
    if (selected.value === undefined || await confirmAction('Удалить выбранное правило из черновика?') === false)
      return;

    draft.value.rules.splice(previous, 1);
    const next = draft.value.rules[Math.min(previous, draft.value.rules.length - 1)];
    if (next)
      selectRule(next);
    else
      mobilePane.value = 'editor';
  }

  function input(event: Event): string {
    const control = event.target;
    if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement) {
      return control.value;
    }

    return '';
  }

  function visibility(value: string): void {
    if (selected.value === undefined)
      return;

    selected.value.header = selected.value.header.replace(/^(Show|Hide)\b/u, value);
  }

  function patch(key: string, value: string): void {
    if (selected.value)
      setCommand(selected.value, key, value);
  }

  function updateColor(key: string, value: string): void {
    if (selected.value === undefined)
      return;

    const channels = rgb(selected.value, key);

    for (let index = 0; index < 3; index += 1) channels[index] = Number.parseInt(value.slice(index * 2 + 1, index * 2 + 3), 16);

    patch(key, channels.join(' '));
  }

  function updateAlpha(key: string, event: Event): void {
    const control = event.target;
    if (selected.value === undefined || !(control instanceof HTMLInputElement))
      return;

    const channels = rgb(selected.value, key);
    const value = control.valueAsNumber;
    if (Number.isFinite(value)) {
      channels[3] = Math.max(0, Math.min(255, Math.round(value)));
      patch(key, channels.join(' '));
    }

    control.value = String(channels[3]);
  }

  function setBeam(color: string, mode = beam.value[1] ?? 'Temp'): void {
    patch('PlayEffect', color ? [color, mode].filter(Boolean).join(' ') : '');
  }

  function setIcon(shape: string, color = minimap.value[1] ?? 'Yellow', size = minimap.value[0] || '1'): void {
    patch('MinimapIcon', shape ? `${size} ${color} ${shape}` : '');
  }

  function editConditions(value: string): void {
    if (selected.value)
      setConditions(selected.value, value);
  }

  function addCondition(): void {
    if (selected.value === undefined)
      return;

    const line = `${conditionKey.value} ${conditionOperator.value} ${conditionValue.value}`;
    editConditions([...conditions(selected.value), line].join('\n'));
  }

  return {
    conditionKey,
    conditionOperator,
    conditionValue,
    fontSize,
    beam,
    minimap,
    sound,
    soundCommand,
    setGameSound,
    addRule,
    copyToGroup,
    splitItem,
    duplicate,
    move,
    removeRule,
    input,
    visibility,
    patch,
    updateColor,
    updateAlpha,
    setBeam,
    setIcon,
    editConditions,
    addCondition,
  };
}
