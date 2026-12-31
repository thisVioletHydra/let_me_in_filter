<template>
  <section class="editor workspace-pane scene-panel" tabindex="0" aria-label="Карточка предмета">
    <header class="scene-heading">
      <div><h2>{{ t('2. Предпросмотр', '2. Preview') }}</h2><p>{{ t('Посмотри, как выглядит дроп в игре', 'See how loot looks in the game') }}</p></div>
    </header>
    <div v-if="selected" class="preview card">
      <div class="scene-identity">
        <div class="scene-name">
          <p class="item-category">{{ itemCategory }}<template v-if="itemMechanic"> · {{ itemMechanic }}</template></p>
          <h1 :title="sceneName">{{ sceneName }}</h1>
          <p v-if="description?.ru && description.ru !== sceneName" class="scene-alias" lang="ru">{{ description.ru }}</p>
        </div>
        <div class="scene-quote">
          <span>{{ testDrop && sample.stack > 1 ? 'Цена стопки' : 'Цена за штуку' }}</span>
          <strong v-if="price" class="money">
            <span>{{ pricePieces.whole }}<small class="money-fraction">{{ pricePieces.fraction }}</small></span> <img draggable="false" :src="moneyIcons[economyUnit]" alt="" width="18" height="18"> <span class="money-unit">{{ economyUnit }}</span>
          </strong>
          <strong v-else>{{ t('Нет котировки', 'No quote') }}</strong>
          <small v-if="price && economyUnit !== 'Divine'">{{ formatPrice(price.divines) }} Divine</small>
          <small v-if="price && testDrop && sample.stack > 1">{{ formatPrice(props.prices.convertPrice(price.divines / sample.stack)) }} {{ economyUnit }} за штуку</small>
          <small v-if="price">poe.ninja · {{ marketTime }}</small>
        </div>
      </div>
      <div class="scene-toolbar">
        <div class="scene-mode" role="group" :aria-label="t('Режим предпросмотра', 'Preview mode')">
          <button type="button" :aria-pressed="!testDrop" @click="testDrop = false">{{ t('Вид правила', 'Rule appearance') }}</button>
          <button type="button" :aria-pressed="testDrop" @click="testDrop = true">{{ t('Проверить в зоне', 'Test in area') }}</button>
        </div>
        <label v-if="testDrop" class="scene-zone">{{ t('Зона', 'Area') }} <input v-model.number="sample.areaLevel" type="number" min="1" max="100" :aria-label="t('Уровень зоны', 'Area level')"></label>
      </div>
      <div class="scene-status" :class="{ filtered: !sceneVisible }" aria-live="polite">
        <span><Eye v-if="sceneVisible" :size="16" aria-hidden="true" /><EyeOff v-else :size="16" aria-hidden="true" /><strong>{{ visibilityLabel }}</strong></span>
        <span v-if="tier" class="market-tier">{{ t('Рынок', 'Market') }} · {{ tier }}</span>
      </div>
      <div class="stage" :style="{ '--beam': namedColor(sceneBeam[0]) }">
        <div v-if="sceneVisible && sceneBeamOn" :key="beamReplay" class="beam" :class="{ 'beam-replay': beamReplay > 0 && sceneBeam[1] === 'Temp' }" aria-hidden="true"></div>
        <img draggable="false" v-if="itemSprite" :data-peek="sceneName" :src="itemSprite" class="ground-item ground-sprite" alt="" width="48" height="48">
        <div v-else class="ground-item ground-marker" aria-hidden="true"></div>
        <div class="drop" :class="{ muted: !sceneVisible }">
          <span v-if="!sceneVisible" class="drop-off">{{ sceneRule?.enabled ? (testDrop ? 'СКРЫТО В ЭТОЙ ЗОНЕ' : 'ПРАВИЛО СКРЫТИЯ') : 'ПРАВИЛО ВЫКЛЮЧЕНО' }}</span>
          <div v-if="sceneVisible || !testDrop" class="item-label" :style="previewStyle">
            {{ sceneLabel }}
          </div>
        </div>
        <button
          v-if="sceneVisible"
          type="button"
          class="drop-audio"
          :class="{ playing: alertPlaying }"
          :disabled="!canPlayAlert"
          :aria-label="canPlayAlert ? `Проиграть игровой звук №${sceneSound.id}` : 'Игровой звук выключен или не выбран'"
          :title="canPlayAlert ? `Звук PoE 2 №${sceneSound.id}` : 'Игровой звук выключен или не выбран'"
          @click="playGameAlert"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 5 6 9H3v6h3l4 4zM14 9a4 4 0 0 1 0 6M17 6a8 8 0 0 1 0 12" />
          </svg>
        </button>
        <button v-if="sceneVisible && sceneBeamOn && sceneBeam[1] === 'Temp'" type="button" class="drop-audio drop-beam" title="Повторить луч" aria-label="Повторить луч" @click="beamReplay += 1">
          <Zap :size="18" />
        </button>
        <button class="minimap" type="button" aria-label="Открыть предпросмотр миникарты" @click="minimapDialog?.showModal()">
          <MinimapPreview :icon="mapIcon" />
        </button>
      </div>
      <div class="scene-explanation" :class="{ filtered: !sceneVisible }">
        <div>
          <h3>{{ t('Почему так?', 'Why?') }}</h3>
          <p>{{ explanation }}</p>
          <p v-if="zone !== 'без ограничения в правиле' && zone !== 'нет совпадения'" class="scene-limit">{{ t('Ограничение зоны:', 'Area restriction:') }} {{ zone }}</p>
        </div>
        <button v-if="testDrop && simulation?.rule.id" type="button" class="scene-action" @click="emit('openMatchedRule')">{{ t('Открыть сработавшее правило', 'Open matched rule') }}</button>
        <button v-else-if="!sceneVisible" type="button" class="scene-action" @click="openSettings">{{ t('Настроить видимость', 'Edit visibility') }}</button>
        <VisibilityReason v-if="testDrop" :scene="scene" :selected="selected" />
      </div>
      <p v-if="testDrop && simulation?.unresolved.length" class="drop-uncertain" role="status">
        Результат предварительный. Не хватило данных для {{ simulation.unresolved.length }} предшествующих правил.
      </p>
      <p v-if="testDrop && hasFilterImports" class="drop-uncertain">
        Подключённые через Import файлы в этой проверке не участвуют.
      </p>
      <div v-if="testDrop" class="drop-test">
        <label class="drop-name">Предмет<input v-model="testName" @input="extracted = ''" type="text" :placeholder="itemName"></label>
        <details>
          <summary>Параметры предмета</summary>
          <div class="field-grid drop-fields">
            <label>Класс<input v-model="sample.itemClass" type="text" :placeholder="classes[0] || 'Например, Waystones'"></label>
            <label>Редкость<select v-model="sample.rarity"><option>Normal</option><option>Magic</option><option>Rare</option><option>Unique</option></select></label>
            <label>Уровень предмета<input v-model.number="sample.itemLevel" type="number" min="1"></label>
            <label>Стопка<input v-model.number="sample.stack" type="number" min="1"></label>
            <label>Уровень камня<input v-model.number="sample.gemLevel" type="number" min="0" :placeholder="String(inferredGemLevel)"></label>
            <label>Тир карты<input v-model.number="sample.waystoneTier" type="number" min="0" max="16" :placeholder="String(inferredWaystoneTier)"></label>
            <label>Тир экипировки<input v-model.number="sample.unidentifiedItemTier" type="number" min="0" placeholder="0"></label>
            <label>Качество<input v-model.number="sample.quality" type="number" min="0"></label>
            <label>Гнёзда<input v-model.number="sample.sockets" type="number" min="0"></label>
            <label class="drop-checkbox"><input v-model="sample.identified" type="checkbox"> Опознано</label>
          </div>
        </details>
      </div>
      <PastedItem v-if="testDrop && extracted && pasted" :item="pasted" :rule="simulation?.rule" :priced="Boolean(price)" :league="market?.league" @craft="emit('craft')" />
      <div v-if="examples.length > 1" class="scene-examples">
        <h3>{{ t('Предметы этого правила', 'Items in this rule') }}</h3>
        <ItemStrip :names="examples" :current="itemName" :sprite-for="spriteFor" @choose="chooseExample" />
      </div>
    </div>
    <template v-if="selected">
      <details v-if="description" class="scene-extra">
        <summary><span>{{ t('О предмете', 'About this item') }}</span><ChevronDown :size="17" aria-hidden="true" /></summary>
        <ItemLore :info="description" :edge="sceneRule ? paint(rgb(sceneRule, 'SetBorderColor')) : undefined" expanded />
      </details>
      <details class="scene-extra">
        <summary><span>{{ t('Рынок и похожие цены', 'Market and similar prices') }}</span><ChevronDown :size="17" aria-hidden="true" /></summary>
        <div class="scene-market">
          <ItemInsights :name="sceneLabel" :quote="itemQuote" :market="market" :unit="economyUnit" :convert-price="props.prices.convertPrice" />
          <PriceNeighbours :quote="itemQuote" :market="market" :rules="rules" :unit="economyUnit" :convert-price="props.prices.convertPrice" :sprite-for="spriteFor" @choose="props.library.pickItem" />
        </div>
      </details>
      <div class="scene-extra matched">
        <button type="button" class="scene-disclosure" :aria-expanded="tab === 'code'" @click="tab = tab === 'code' ? 'items' : 'code'"><span>{{ t('Код и детали правила', 'Rule code and details') }}</span><ChevronDown :size="17" aria-hidden="true" :class="{ rotated: tab === 'code' }" /></button>
        <div v-if="tab === 'code'" class="scene-code">
          <p>{{ appearanceReason }}</p>
          <pre>{{ selectedCode }}</pre>
          <button v-if="bases.length > 1 && bases.includes(itemName) && command(selected, 'BaseType').startsWith('==')" class="scene-action" type="button" @click="emit('splitItem')">Вынести {{ itemName }} в отдельное правило</button>
        </div>
      </div>
    </template>
    <div v-else class="notice">
      {{ t('Выбери предмет слева, чтобы увидеть дроп и его правило.', 'Choose an item on the left to see its drop and rule.') }}
    </div>
    <footer class="file-status">
      <span :title="gameFile">{{ dirty ? '● Есть несохранённые правки' : loading ? 'Читаю файл…' : connected ? '✓ Синхронизировано с открытым файлом' : 'Импорт и экспорт доступны локально' }}</span><button v-if="connected" class="text-button" @click="load()">
        Перечитать файл
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio.ts';
import type { useStudioDocument } from '#shared/studio/use-studio-document.ts';
import type { useRuleLibrary } from '#shared/studio/use-rule-library.ts';
import type { useDropScene } from './use-drop-scene.ts';
import type { useStudioPrices } from '#shared/studio/use-studio-prices.ts';

import { ChevronDown, Eye, EyeOff, Zap } from 'lucide-vue-next';
import { computed, nextTick } from 'vue';
import { english } from '#i18n/locale.ts';
import { command, conditions, marketGroup } from '#filter/core/studio.ts';
import { namedColor, paint, rgb } from '#shared/studio/studio-look.ts';
import { formatPrice, moneyIcons, priceParts } from '#shared/studio/use-studio-prices.ts';

import ItemInsights from './ItemInsights.vue';
import ItemLore from './ItemLore.vue';
import PastedItem from './PastedItem.vue';
import ItemStrip from './ItemStrip.vue';
import PriceNeighbours from './PriceNeighbours.vue';
import VisibilityReason from './VisibilityReason.vue';
import MinimapPreview from './MinimapPreview.vue';

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  library: ReturnType<typeof useRuleLibrary>,
  scene: ReturnType<typeof useDropScene>,
  prices: ReturnType<typeof useStudioPrices>,
  rules: Rule[],
}>();

const emit = defineEmits<{ splitItem: [], openMatchedRule: [], craft: [] }>();
const tab = defineModel<'items' | 'code'>('tab', { required: true });

const {
  connected,
  loading,
  dirty,
  gameFile,
  economyUnit,
  market,
  hasFilterImports,
  load,
} = props.files;

const {
  bases,
  classes,
  example,
  itemName,
  selected,
  selectedCode,
} = props.library;

const {
  extracted,
  pasted,
  testDrop,
  testName,
  beamReplay,
  sample,
  alertPlaying,
  sceneLabel,
  sceneName,
  itemSprite,
  inferredWaystoneTier,
  inferredGemLevel,
  simulation,
  sceneRule,
  sceneVisible,
  sceneBeam,
  sceneBeamOn,
  minimapDialog,
  mapIcon,
  sceneSound,
  spriteFor,
  canPlayAlert,
  price,
  itemQuote,
  itemMechanic,
  itemCategory,
  description,
  appearanceReason,
  previewStyle,
  playGameAlert,
} = props.scene;

const { marketTime } = props.prices;
const t = (ru: string, en: string) => english ? en : ru;
const examples = computed(() => bases.value.length ? bases.value : classes.value);
const visibilityLabel = computed(() => {
  if (!sceneRule.value?.enabled)
    return t('Правило выключено', 'Rule disabled');

  const state = sceneVisible.value ? t('Отображается', 'Shown') : t('Скрыто', 'Hidden');

  return testDrop.value && (simulation.value?.unresolved.length || hasFilterImports.value) ? t('Предварительно: ', 'Tentative: ') + state : state;
});
const explanation = computed(() => {
  const rule = sceneRule.value;
  if (testDrop.value) {
    if (simulation.value?.rule.id === null || simulation.value?.rule.id === undefined)
      return t('Ни одно правило не совпало. Используется оформление по умолчанию.', 'No rule matched. Default appearance is used.');

    return sceneVisible.value
      ? t('Условия сработавшего правила совпали: предмет виден в выбранной зоне.', 'The matched rule conditions were met: loot is shown in this area.')
      : t('Условия правила скрытия совпали: подпись предмета не появляется в выбранной зоне.', 'A hide rule matched: the loot label is hidden in this area.');
  }

  if (!rule?.enabled)
    return t('Выключенное правило не участвует в фильтре. Включи его в настройках справа.', 'A disabled rule is not used by the filter. Enable it in the settings.');

  return sceneVisible.value
    ? t('Выбранное правило показывает предмет. Проверка в зоне учтёт и остальные правила.', 'The selected rule shows loot. Testing in an area also checks the other rules.')
    : t('Выбранное правило скрывает предмет. Измени видимость в настройках или проверь результат в зоне.', 'The selected rule hides loot. Edit visibility in settings or test the result in an area.');
});

function openSettings(): void {
  props.library.mobilePane.value = 'properties';
  void nextTick(() => document.querySelector<HTMLElement>('.workspace > .properties')?.focus());
}

const pricePieces = computed(() => priceParts(price.value?.amount));
const tier = computed(() => sceneRule.value && marketGroup(sceneRule.value)?.tier);
const zone = computed(() => {
  if (testDrop.value && !simulation.value?.rule.id)
    return 'нет совпадения';

  const ids = testDrop.value ? simulation.value?.overrides ?? [] : [selected.value?.id];
  const limits = props.scene.rules.value.filter((rule) => ids.includes(rule.id))
    .flatMap(conditions)
    .filter((line) => /^\s*AreaLevel\b/u.test(line))
    .map((line) => line.trim().slice(9).trim());

  return limits.map(humanLimit).join(' · ') || 'без ограничения в правиле';
});

function humanLimit(limit: string): string {
  const match = /^(>=|>|<=|<|==|=)\s*(\d+)$/u.exec(limit);
  if (match === null || match === undefined)
    return limit;

  const n = Number(match[2]);
  if (match[1] === '>=' || match[1] === '>')
    return t('от ', 'from ') + (match[1] === '>' ? n + 1 : n);

  if (match[1] === '<=' || match[1] === '<')
    return t('до ', 'up to ') + (match[1] === '<' ? n - 1 : n);

  return String(n);
}

function chooseExample(name: string): void {
  testDrop.value = false;
  testName.value = '';
  example.value = name;
}
</script>

<style scoped src="./scene-panel.css"></style>
