<template>
  <aside v-if="selected" class="properties workspace-pane" tabindex="0" aria-label="Свойства правила">
    <header class="inspector-heading">
      <div>
        <h2 class="inspector-step">3. Настрой отображение</h2>
        <p class="inspector-item">{{ itemName }}</p>
        <p class="kicker">Правило {{ selectedIndex + 1 }} из {{ ruleCount }} · черновик</p>
      </div>
      <div class="rule-enabled">
        <label class="switch" title="Правило активно"><input v-model="selected.enabled" type="checkbox" role="switch" aria-label="Правило активно"><span aria-hidden="true"></span></label>
        <span>{{ selected.enabled ? 'Включено' : 'Выключено' }}</span>
      </div>
    </header>
    <section class="inspector-scope" aria-label="Что изменится">
      <div class="scope-heading"><Layers :size="17" aria-hidden="true" /><strong>{{ scope.title }}</strong></div>
      <p>{{ scope.description }}</p>
      <p v-if="!selected.enabled" class="scope-off">Правило выключено и не участвует в проверке фильтра. Изменения сохраняются в черновике.</p>
      <button v-if="scope.canSplit" type="button" class="scope-split" @click="splitItem"><Scissors :size="15" aria-hidden="true" /> Только {{ itemName }}</button>
      <p v-if="scope.canSplit" class="scope-caption">Сначала вынесет этот предмет в отдельное правило. Остальные останутся в исходном.</p>
    </section>

    <nav class="segmented full inspector-nav" aria-label="Разделы свойств">
      <button type="button" :class="{ active: inspector === 'look' }" :aria-pressed="inspector === 'look'" @click="inspector = 'look'">
        Основное
      </button>
      <button type="button" :class="{ active: inspector === 'effects' }" :aria-pressed="inspector === 'effects'" @click="inspector = 'effects'">
        Эффекты
      </button>
      <button type="button" :class="{ active: inspector === 'conditions' }" :aria-pressed="inspector === 'conditions'" @click="inspector = 'conditions'">
        Условия
      </button>
    </nav>

    <section v-if="inspector === 'look'" class="property">
      <h3>Показывать предметы?</h3>
      <p class="control-note">Если проверка дошла до этого правила и условия совпали, оно покажет или скроет предмет.</p>
      <div class="segmented full">
        <button type="button" :aria-pressed="selected.header.startsWith('Show')" :class="{ active: selected.header.startsWith('Show') }" @click="visibility('Show')"><Eye :size="16" aria-hidden="true" />
          Показывать
        </button><button type="button" :aria-pressed="selected.header.startsWith('Hide')" :class="{ active: selected.header.startsWith('Hide') }" @click="visibility('Hide')"><EyeOff :size="16" aria-hidden="true" />
          Скрывать
        </button>
      </div>
      <label class="label-row"><span>Размер подписи</span><output>{{ fontSize }} px</output><input type="range" aria-label="Размер подписи" min="18" max="45" :value="fontSize" @input="patch('SetFontSize', input($event))"></label>
    </section>

    <section v-if="inspector === 'look'" class="property">
      <h3>Цвета подписи</h3>
      <p class="control-note">Нажми цвет, чтобы поменять оттенок или прозрачность. Крестик вернёт цвет игры.</p>
      <div v-for="field in colorFields" :key="field.key" class="color-row">
        <span class="color-name">{{ field.title }}</span>
        <button
          type="button"
          class="color-trigger"
          :popovertarget="`color-${field.key}`"
          :aria-label="`Цвет и прозрачность: ${field.title}`"
        >
          <span class="color-swatch" :style="{ '--swatch': paint(rgb(selected, field.key)) }"></span>
          <span>{{ hex(rgb(selected, field.key)).toUpperCase() }}</span>
          <span class="swatch-alpha">{{ Math.round(rgb(selected, field.key)[3] * 100 / 255) }}%</span>
        </button>
        <button class="clear" :disabled="!command(selected, field.key)" :aria-label="`Сбросить цвет «${field.title}»`" title="Цвет игры" @click="patch(field.key, '')">
          ×
        </button>
        <div :id="`color-${field.key}`" class="color-popover" popover :aria-label="`Настройки цвета: ${field.title}`" role="group">
          <div class="color-popover-head">
            <strong>{{ field.title }}</strong>
            <button type="button" class="clear" :popovertarget="`color-${field.key}`" popovertargetaction="hide" aria-label="Закрыть настройки цвета">
              ×
            </button>
          </div>
          <label class="solid-color">
            <span>Цвет</span>
            <input type="color" :value="hex(rgb(selected, field.key))" @input="updateColor(field.key, input($event))">
          </label>
          <div class="alpha-control">
            <label :for="`alpha-${field.key}`">Непрозрачность</label>
            <output :for="`alpha-${field.key}`">{{ Math.round(rgb(selected, field.key)[3] * 100 / 255) }}%</output>
            <input
              :id="`alpha-${field.key}`"
              class="alpha-range"
              type="range"
              min="0"
              max="255"
              :style="{ '--solid': hex(rgb(selected, field.key)) }"
              :value="rgb(selected, field.key)[3]"
              @input="updateAlpha(field.key, $event)"
            >
            <input class="alpha-value" type="number" min="0" max="255" step="1" :aria-label="`Альфа «${field.title}», от 0 до 255`" :value="rgb(selected, field.key)[3]" @change="updateAlpha(field.key, $event)">
          </div>
        </div>
      </div>
    </section>

    <section v-if="inspector === 'effects'" class="property">
      <h3>Эффекты при выпадении</h3>
      <p class="control-note">Луч, значок на миникарте и звук помогают заметить предмет. Это не меняет условия или видимость.</p>
      <div class="field-grid">
        <label>Луч<select aria-label="Луч" :value="beam[0] || ''" @change="setBeam(input($event))"><option value="">Нет</option><option v-for="(_, color) in gameColors" :key="color">{{ color }}</option></select></label>
        <label>Длительность<select aria-label="Длительность" :disabled="!beam[0]" :value="beam[1] || ''" @change="setBeam(beam[0], input($event))"><option value="">Постоянно</option><option value="Temp">Кратко</option></select></label>
        <label>Миникарта<select aria-label="Миникарта" :value="minimap[2] || ''" @change="setIcon(input($event))"><option value="">Нет</option><option v-for="(_, shape) in gameIcons" :key="shape">{{ shape }}</option></select></label>
        <label>Цвет значка<select aria-label="Цвет значка" :disabled="!minimap[2]" :value="minimap[1] || 'Yellow'" @change="setIcon(minimap[2], input($event))"><option v-for="(_, color) in gameColors" :key="color">{{ color }}</option></select></label>
        <label>Размер значка<select aria-label="Размер значка" :disabled="!minimap[2]" :value="minimap[0] || '1'" @change="setIcon(minimap[2], minimap[1], input($event))"><option value="0">Крупный</option><option value="1">Средний</option><option value="2">Мелкий</option></select></label>
        <label>Звук<select aria-label="Звук" :value="sound[0] === 'None' ? '' : sound[0]" @change="setGameSound(input($event))"><option value="">Нет</option><option v-for="id in 16" :key="id" :value="id">№ {{ id }}</option></select></label>
      </div>
      <label v-if="sound[0] && sound[0] !== 'None'" class="label-row"><span>Громкость</span><output>{{ sound[1] || 50 }}</output><input type="range" min="0" max="300" :value="sound[1] || 50" @input="patch(soundCommand, `${sound[0]} ${input($event)}`)"></label>
    </section>

    <section v-if="inspector === 'conditions'" class="property">
      <h3>Когда применяется правило</h3>
      <p class="control-note">Условия определяют, к каким предметам применяется правило. Изменения могут затронуть больше предметов.</p>
      <div class="condition-builder">
        <select v-model="conditionKey" aria-label="Параметр условия">
          <option>ItemLevel</option><option>AreaLevel</option><option>StackSize</option><option>GemLevel</option><option>Quality</option><option>Sockets</option><option>WaystoneTier</option>
        </select>
        <select v-model="conditionOperator" aria-label="Оператор">
          <option>&gt;=</option><option>&lt;=</option><option>==</option><option>&gt;</option><option>&lt;</option>
        </select>
        <input v-model.number="conditionValue" type="number" min="0" aria-label="Число">
        <button type="button" aria-label="Добавить условие" title="Добавить условие" :disabled="!Number.isInteger(conditionValue) || conditionValue < 0" @click="addCondition">
          ＋
        </button>
      </div>
      <textarea class="condition-source" :value="conditions(selected).join('\n')" rows="5" spellcheck="false" aria-label="Условия правила в синтаксисе PoE 2" @change="editConditions(input($event))"></textarea>
      <p>Одно условие на строку. Игра проверяет правила сверху вниз.</p>
    </section>
    <DropVerdict @preview="library.mobilePane.value = 'editor'" :scene="scene" :selected="selected" />

    <section class="inspector-group" aria-label="Копировать оформление">
      <strong>Применить оформление к группе</strong>
      <p>Группа «{{ groupOf(selected) }}» · {{ groupTargets }} других правил. Копирует цвета, размер, луч, значок и обычный звук. Условия и «показывать / скрывать» не меняются.</p>
      <button type="button" :disabled="groupTargets === 0" @click="copyToGroup"><Copy :size="16" aria-hidden="true" /> На всю группу</button>
    </section>
    <details class="inspector-actions">
      <summary><Settings2 :size="16" aria-hidden="true" /> Действия с правилом</summary>
      <p>Правила проверяются сверху вниз. Изменение порядка может изменить видимость других предметов.</p>
      <div class="property-actions">
        <button type="button" :disabled="selectedIndex === 0" title="Выше" @click="move(-1)"><ArrowUp :size="15" aria-hidden="true" /> Выше</button>
        <button type="button" :disabled="selectedIndex === ruleCount - 1" title="Ниже" @click="move(1)"><ArrowDown :size="15" aria-hidden="true" /> Ниже</button>
        <button type="button" @click="duplicate"><Copy :size="15" aria-hidden="true" /> Копия</button>
        <button type="button" class="delete" @click="removeRule"><Trash2 :size="15" aria-hidden="true" /> Удалить</button>
      </div>
    </details>
  </aside>
</template>

<script setup lang="ts">
import type { useDropScene } from './use-drop-scene.ts';
import type { useRuleActions } from './use-rule-actions.ts';
import type { useRuleLibrary } from '#shared/studio/use-rule-library.ts';

import { computed } from 'vue';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Layers, Scissors, Settings2, Trash2 } from 'lucide-vue-next';
import { command, conditions, groupOf } from '#filter/core/studio.ts';
import { colorFields, gameColors, gameIcons, hex, paint, rgb } from '#shared/studio/studio-look.ts';
import { inspectorGroupTargets, inspectorScope } from './rule-inspector-scope.ts';

import DropVerdict from './DropVerdict.vue';

const props = defineProps<{
  scene: ReturnType<typeof useDropScene>,
  actions: ReturnType<typeof useRuleActions>,
  library: ReturnType<typeof useRuleLibrary>,
  ruleCount: number,
}>();

const inspector = defineModel<'look' | 'effects' | 'conditions'>('inspector', { required: true });

const { library } = props;
const { selected, selectedIndex, itemName } = library;
const scope = computed(() => inspectorScope(selected.value, itemName.value));
const groupTargets = computed(() => inspectorGroupTargets(selected.value, props.scene.draft.value.rules));

const {
  conditionKey,
  conditionOperator,
  conditionValue,
  fontSize,
  beam,
  minimap,
  sound,
  soundCommand,
  setGameSound,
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
} = props.actions;
</script>

<style scoped src="./rule-inspector.css"></style>
