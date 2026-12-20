<template>
  <section class="editor workspace-pane" tabindex="0" aria-label="Карточка предмета">
    <div v-if="selected" class="preview card">
      <div v-if="testDrop && extracted" class="parsed" role="status">
        <strong>{{ extracted }}</strong>
        <span>{{ sample.itemClass === 'Stackable Currency' ? 'Валюта' : [sample.itemClass, sample.rarity].filter(Boolean).join(' · ') }} · {{ sample.itemLevel ? 'iLvl ' + sample.itemLevel : 'iLvl неизвестен' }} · ×{{ sample.stack }}</span>
        <span v-if="sample.unidentifiedItemTier">Тир предмета {{ sample.unidentifiedItemTier }}</span>
        <span v-if="!simulation?.rule.id">Совпадений нет. Показан стандартный вид.</span>
        <span>Зона для проверки задаётся вручную. Недостающие параметры приблизительны.</span>
      </div>
      <div class="item-overview">
        <div class="item-overview-main">
          <p class="item-category">
            {{ itemCategory }}<template v-if="itemMechanic">
              · {{ itemMechanic }}
            </template>
          </p>
          <ItemStrip :names="bases.length ? bases : classes" :current="itemName" :sprite-for="spriteFor" @choose="chooseExample" />
          <h1 :title="sceneName">
            {{ sceneName }}
          </h1>
          <ItemLore v-if="description" :info="description" :edge="sceneRule ? paint(rgb(sceneRule, 'SetBorderColor')) : undefined" />
        </div>
        <div class="item-price" :title="price ? `Снимок poe.ninja · ${marketTime}` : undefined">
          <span>{{ testDrop && sample.stack > 1 ? 'Цена стопки' : 'Цена за штуку' }}</span>
          <strong v-if="price" class="money">
            <span>{{ pricePieces.whole }}<small class="money-fraction">{{ pricePieces.fraction }}</small></span> <img draggable="false" :src="moneyIcons[economyUnit]" alt="" width="18" height="18"> <span class="money-unit">{{ economyUnit }}</span>
          </strong>
          <strong v-else>Нет котировки</strong>
          <small v-if="price && economyUnit !== 'Divine'">{{ formatPrice(price.divines) }} Divine</small>
          <small v-if="price && testDrop && sample.stack > 1">{{ formatPrice(props.prices.convertPrice(price.divines / sample.stack)) }} {{ economyUnit }} за штуку</small>
        </div>
        <div class="facts">
          <strong v-if="tier">{{ 'Рынок · ' + tier }}</strong>
          <span v-if="sceneVisible">Уровень зоны · {{ zone }}</span>
          <span v-if="price">poe.ninja · {{ marketTime }}</span>
        </div>
        <p v-if="sceneVisible || (testDrop && simulation?.rule.id)" class="item-rule">
          <i v-if="sceneVisible" :style="{ background: sceneRule ? paint(rgb(sceneRule, 'SetBorderColor')) : undefined }" aria-hidden="true"></i>
          <span v-if="sceneVisible" :title="appearanceReason">{{ appearanceReason }}</span>
          <button v-if="testDrop && simulation?.rule.id" class="text-button" @click="emit('openMatchedRule')">
            Открыть правило
          </button>
        </p>
      </div>
      <div class="card-top scene-bar">
        <ItemInsights :name="sceneLabel" :quote="itemQuote" :market="market" :unit="economyUnit" :convert-price="props.prices.convertPrice" />
      </div>
      <div v-if="testDrop" class="drop-test">
        <label class="drop-name">Предмет<input v-model="testName" @input="extracted = ''" type="text" :placeholder="itemName"></label>
        <label>Уровень зоны для проверки<input v-model.number="sample.areaLevel" type="number" min="1"></label>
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
        <p v-if="simulation?.unresolved.length" class="drop-uncertain" role="status">
          Результат предварительный. Не хватило данных для {{ simulation.unresolved.length }} предшествующих правил.
        </p>
        <p v-if="hasFilterImports" class="drop-uncertain">
          Подключённые через Import файлы в этой проверке не участвуют.
        </p>
      </div>
      <div class="stage" :style="{ '--beam': namedColor(sceneBeam[0]) }">
        <div v-if="sceneVisible && sceneBeamOn" :key="beamReplay" class="beam" :class="{ 'beam-replay': beamReplay > 0 && sceneBeam[1] === 'Temp' }" aria-hidden="true"></div>
        <img draggable="false" v-if="itemSprite" :src="itemSprite" class="ground-item ground-sprite" alt="" width="48" height="48">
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
      <VisibilityReason :scene="scene" :selected="selected" />
    </div>

    <div v-if="selected" class="card matched">
      <div class="card-top">
        <div><h2>Код правила</h2></div>
        <div class="matched-actions">
          <button v-if="bases.length > 1 && bases.includes(itemName) && command(selected, 'BaseType').startsWith('==')" class="text-button" @click="emit('splitItem')">
            Вынести {{ itemName }} в отдельное правило
          </button>
          <button class="button" :aria-pressed="tab === 'code'" @click="tab = tab === 'code' ? 'items' : 'code'">
            {{ tab === 'code' ? 'Скрыть' : 'Показать' }}
          </button>
        </div>
      </div>
      <pre v-if="tab === 'code'">{{ selectedCode }}</pre>
    </div>
    <PriceNeighbours v-if="selected" :quote="itemQuote" :market="market" :rules="rules" :unit="economyUnit" :convert-price="props.prices.convertPrice" :sprite-for="spriteFor" @choose="props.library.pickItem" />
    <div v-else class="notice">
      Добавь правило для предпросмотра.
    </div>
    <footer class="file-status">
      <span :title="gameFile">{{ dirty ? '● Есть несохранённые правки' : loading ? 'Читаю файл…' : connected ? '✓ Синхронизировано с открытым файлом' : 'Импорт и экспорт доступны локально' }}</span><button v-if="connected" class="text-button" @click="load()">
        Перечитать файл
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { useStudioDocument } from '../../composables/use-studio-document.ts';
import type { useRuleLibrary } from '../../composables/use-rule-library.ts';
import type { useDropScene } from '../../composables/use-drop-scene.ts';
import type { useStudioPrices } from '../../composables/use-studio-prices.ts';

import { Zap } from 'lucide-vue-next';
import { computed } from 'vue';
import { command, conditions, marketGroup } from '#filter/core/studio';
import { namedColor, paint, rgb } from '../../studio/studio-look.ts';
import { formatPrice, moneyIcons, priceParts } from '../../composables/use-studio-prices.ts';

import ItemInsights from './ItemInsights.vue';
import ItemLore from './ItemLore.vue';
import ItemStrip from './ItemStrip.vue';
import PriceNeighbours from './PriceNeighbours.vue';
import VisibilityReason from './VisibilityReason.vue';
import MinimapPreview from '../minimap/MinimapPreview.vue';

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  library: ReturnType<typeof useRuleLibrary>,
  scene: ReturnType<typeof useDropScene>,
  prices: ReturnType<typeof useStudioPrices>,
  rules: Rule[],
}>();

const emit = defineEmits<{ splitItem: [], openMatchedRule: [] }>();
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

const pricePieces = computed(() => priceParts(price.value?.amount));
const tier = computed(() => sceneRule.value && marketGroup(sceneRule.value)?.tier);
const zone = computed(() => {
  if (testDrop.value && !simulation.value?.rule.id)
    return 'нет совпадения';

  const ids = testDrop.value ? simulation.value?.overrides ?? [] : [selected.value?.id];
  const limits = props.scene.draft.value.rules.filter((rule) => ids.includes(rule.id))
    .flatMap(conditions)
    .filter((line) => /^\s*AreaLevel\b/u.test(line))
    .map((line) => line.trim().slice(9).trim());

  return limits.join(' · ') || 'без ограничения в правиле';
});

function chooseExample(name: string): void {
  testDrop.value = false;
  testName.value = '';
  example.value = name;
}
</script>
