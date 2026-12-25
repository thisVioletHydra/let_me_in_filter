<template>
  <aside v-if="selected" class="properties workspace-pane" tabindex="0" aria-label="Свойства правила">
    <div class="section-head">
      <div>
        <h2>Свойства</h2><p class="kicker">
          Правило {{ selectedIndex + 1 }} из {{ ruleCount }}
        </p>
      </div>
      <label class="switch" title="Правило активно"><input v-model="selected.enabled" type="checkbox" role="switch" aria-label="Правило активно"><span aria-hidden="true"></span></label>
    </div>
    <div class="property-actions">
      <button title="Выше" :disabled="selectedIndex === 0" @click="move(-1)">
        ↑
      </button><button title="Ниже" :disabled="selectedIndex === ruleCount - 1" @click="move(1)">
        ↓
      </button><button @click="duplicate">
        Копия
      </button><button class="delete" @click="removeRule">
        Удалить
      </button>
    </div>

    <nav class="segmented full inspector-nav" aria-label="Разделы свойств">
      <button :class="{ active: inspector === 'look' }" :aria-pressed="inspector === 'look'" @click="inspector = 'look'">
        Вид
      </button>
      <button :class="{ active: inspector === 'effects' }" :aria-pressed="inspector === 'effects'" @click="inspector = 'effects'">
        Эффекты
      </button>
      <button :class="{ active: inspector === 'conditions' }" :aria-pressed="inspector === 'conditions'" @click="inspector = 'conditions'">
        Условия
      </button>
    </nav>

    <section v-if="inspector === 'look'" class="property">
      <h3>Видимость</h3>
      <div class="segmented full">
        <button :class="{ active: selected.header.startsWith('Show') }" @click="visibility('Show')">
          Показывать
        </button><button :class="{ active: selected.header.startsWith('Hide') }" @click="visibility('Hide')">
          Скрывать
        </button>
      </div>
      <label class="label-row"><span>Размер подписи</span><output>{{ fontSize }} px</output><input type="range" min="18" max="45" :value="fontSize" @input="patch('SetFontSize', input($event))"></label>
    </section>

    <section v-if="inspector === 'look'" class="property">
      <div class="property-title">
        <h3>Оформление</h3><button class="text-button" @click="copyToGroup">
          На всю группу
        </button>
      </div>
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
      <h3>Эффекты</h3>
      <div class="field-grid">
        <label>Луч<select :value="beam[0] || ''" @change="setBeam(input($event))"><option value="">Нет</option><option v-for="(_, color) in gameColors" :key="color">{{ color }}</option></select></label>
        <label>Длительность<select :disabled="!beam[0]" :value="beam[1] || ''" @change="setBeam(beam[0], input($event))"><option value="">Постоянно</option><option value="Temp">Кратко</option></select></label>
        <label>Миникарта<select :value="minimap[2] || ''" @change="setIcon(input($event))"><option value="">Нет</option><option v-for="(_, shape) in gameIcons" :key="shape">{{ shape }}</option></select></label>
        <label>Цвет значка<select :disabled="!minimap[2]" :value="minimap[1] || 'Yellow'" @change="setIcon(minimap[2], input($event))"><option v-for="(_, color) in gameColors" :key="color">{{ color }}</option></select></label>
        <label>Размер значка<select :disabled="!minimap[2]" :value="minimap[0] || '1'" @change="setIcon(minimap[2], minimap[1], input($event))"><option value="0">Крупный</option><option value="1">Средний</option><option value="2">Мелкий</option></select></label>
        <label>Звук<select :value="sound[0] === 'None' ? '' : sound[0]" @change="setGameSound(input($event))"><option value="">Нет</option><option v-for="id in 16" :key="id" :value="id">№ {{ id }}</option></select></label>
      </div>
      <label v-if="sound[0] && sound[0] !== 'None'" class="label-row"><span>Громкость</span><output>{{ sound[1] || 50 }}</output><input type="range" min="0" max="300" :value="sound[1] || 50" @input="patch(soundCommand, `${sound[0]} ${input($event)}`)"></label>
    </section>

    <section v-if="inspector === 'conditions'" class="property">
      <h3>Условия</h3>
      <div class="condition-builder">
        <select v-model="conditionKey" aria-label="Параметр условия">
          <option>ItemLevel</option><option>AreaLevel</option><option>StackSize</option><option>GemLevel</option><option>Quality</option><option>Sockets</option><option>WaystoneTier</option>
        </select>
        <select v-model="conditionOperator" aria-label="Оператор">
          <option>&gt;=</option><option>&lt;=</option><option>==</option><option>&gt;</option><option>&lt;</option>
        </select>
        <input v-model.number="conditionValue" type="number" min="0" aria-label="Число">
        <button title="Добавить условие" :disabled="!Number.isInteger(conditionValue) || conditionValue < 0" @click="addCondition">
          ＋
        </button>
      </div>
      <textarea class="condition-source" :value="conditions(selected).join('\n')" rows="5" spellcheck="false" aria-label="Условия правила в синтаксисе PoE 2" @change="editConditions(input($event))"></textarea>
      <p>Одно условие на строку. Игра проверяет правила сверху вниз.</p>
    </section>
    <DropVerdict @preview="library.mobilePane.value = 'editor'" :scene="scene" :selected="selected" />
  </aside>
</template>

<script setup lang="ts">
import type { useDropScene } from '../../composables/use-drop-scene.ts';
import type { useRuleActions } from '../../composables/use-rule-actions.ts';
import type { useRuleLibrary } from '../../composables/use-rule-library.ts';

import { command, conditions } from '#filter/core/studio';
import { colorFields, gameColors, gameIcons, hex, paint, rgb } from '../../studio/preview/studio-look.ts';

import DropVerdict from '../item/DropVerdict.vue';

const props = defineProps<{
  scene: ReturnType<typeof useDropScene>,
  actions: ReturnType<typeof useRuleActions>,
  library: ReturnType<typeof useRuleLibrary>,
  ruleCount: number,
}>();

const inspector = defineModel<'look' | 'effects' | 'conditions'>('inspector', { required: true });

const { library } = props;
const { selected, selectedIndex } = library;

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
