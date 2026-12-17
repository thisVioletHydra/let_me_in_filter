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
          <h1 :title="sceneName">
            {{ sceneName }}
          </h1>
          <p v-if="description" class="item-description" :title="description">
            {{ description }}
          </p>
          <a v-if="!description && wikiUrl" :href="wikiUrl" target="_blank" rel="noopener noreferrer" class="item-wiki">О предмете в PoE 2 Wiki ↗</a>
        </div>
        <div class="item-price" :title="price ? `Снимок poe.ninja · ${marketTime}` : undefined">
          <span>{{ testDrop && sample.stack > 1 ? 'Цена стопки' : 'Цена за штуку' }}</span>
          <strong v-if="price" class="money">
            {{ formatPrice(price.amount) }} <img :src="moneyIcons[economyUnit]" alt="" width="16" height="16"> {{ economyUnit }}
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
        <VisibilityReason :scene="scene" :selected="selected" />
        <p v-if="sceneVisible || (testDrop && simulation?.rule.id)" class="item-rule">
          <i v-if="sceneVisible" :style="{ background: sceneRule ? paint(rgb(sceneRule, 'SetBorderColor')) : undefined }" aria-hidden="true"></i>
          <span v-if="sceneVisible" :title="appearanceReason">{{ appearanceReason }}</span>
          <button v-if="testDrop && simulation?.rule.id" class="text-button" @click="emit('openMatchedRule')">
            Открыть правило
          </button>
        </p>
      </div>
      <div class="card-top scene-bar">
        <div><h2>Сцена дропа</h2></div>
        <div class="scene-tools">
          <button class="button" :aria-pressed="testDrop" @click="testDrop = !testDrop">
            {{ testDrop ? 'К виду правила' : 'Проверить дроп' }}
          </button>
          <div class="segmented">
            <button :class="{ active: stage === 'dark' }" @click="stage = 'dark'">
              Тёмный
            </button><button :class="{ active: stage === 'light' }" @click="stage = 'light'">
              Светлый
            </button>
          </div>
        </div>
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
      <div class="stage" :class="{ light: stage === 'light' }" :style="{ '--beam': namedColor(sceneBeam[0]) }">
        <div v-if="sceneVisible && sceneBeamOn" :key="beamReplay" class="beam" :class="{ 'beam-replay': beamReplay > 0 && sceneBeam[1] === 'Temp' }" aria-hidden="true"></div>
        <img v-if="itemSprite" :src="itemSprite" class="ground-item ground-sprite" alt="" width="48" height="48">
        <div v-else class="ground-item ground-marker" aria-hidden="true"></div>
        <div class="drop" :class="{ muted: !sceneVisible }">
          <span v-if="!sceneVisible" class="drop-off">{{ sceneRule?.enabled ? (testDrop ? 'СКРЫТО В ЭТОЙ ЗОНЕ' : 'ПРАВИЛО СКРЫТИЯ') : 'ПРАВИЛО ВЫКЛЮЧЕНО' }}</span>
          <div v-if="sceneVisible || !testDrop" class="item-label" :style="[previewStyle, customFont ? { fontFamily: 'LocalPreview' } : {}]">
            {{ sceneName }}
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
        <button class="minimap" type="button" aria-label="Открыть предпросмотр миникарты" @click="minimapDialog?.showModal()">
          <MinimapPreview :icon="mapIcon" />
        </button>
      </div>
      <dl class="drop-effects">
        <div>
          <dt>Звук</dt><dd>{{ sceneVisible ? sceneSound.label : 'Скрыт' }}</dd>
        </div>
        <div>
          <dt>Луч</dt><dd>{{ sceneVisible && sceneBeamOn ? `${sceneBeam[0]} · ${sceneBeam[1] === 'Temp' ? 'кратко' : 'постоянно'}` : 'Нет' }}</dd>
          <button v-if="sceneVisible && sceneBeamOn && sceneBeam[1] === 'Temp'" type="button" class="text-button" @click="beamReplay += 1">
            Повторить луч
          </button>
        </div>
        <div>
          <dt>Миникарта</dt><dd v-if="sceneVisible && sceneIconOn">
            <MinimapMarker :shape="sceneIcon[2]" :color="namedColor(sceneIcon[1])" :size="12" /> {{ sceneIcon[2] }} · {{ mapSize.label }} ({{ mapSize.id }})
          </dd><dd v-else>
            Нет
          </dd>
        </div>
      </dl>
      <div v-if="sceneRule" class="palette">
        <div v-for="field in colorFields" :key="field.key">
          <span><i :style="{ background: paint(rgb(sceneRule, field.key)) }"></i>{{ field.title }}</span>
          <code>{{ rgb(sceneRule, field.key).join(' ') }}</code>
        </div>
      </div>
      <details class="render-options">
        <summary>Шрифт {{ sceneRule && command(sceneRule, 'SetFontSize') || 32 }} · цвета RGBA · настройки вида</summary>
        <p>Превью использует Fontin SmallCaps или замену Ysabeau SC. Свой шрифт действует только в этой вкладке и не меняет фильтр.</p>
        <input type="file" accept=".ttf,.otf,.woff,.woff2" aria-label="Шрифт для превью" @change="loadFont">
        <span role="status">{{ fontStatus }}</span>
        <button v-if="customFont" class="text-button" @click="customFont = false; fontStatus = ''">Сбросить</button>
      </details>
    </div>

    <div v-if="selected" class="card matched">
      <div class="card-top">
        <div><h2>Предметы правила</h2><span v-if="bases.length > 1" class="tag">{{ bases.length }}</span></div>
        <div class="segmented">
          <button :class="{ active: tab === 'items' }" @click="tab = 'items'">
            Список
          </button><button :class="{ active: tab === 'code' }" @click="tab = 'code'">
            Код
          </button>
        </div>
      </div>
      <pre v-if="tab === 'code'">{{ selectedCode }}</pre>
      <div v-else class="matched-body">
        <div v-if="bases.length" class="item-options item-gallery">
          <button v-for="base in pagedItems" :key="base" type="button" :class="{ active: itemName === base }" :aria-pressed="itemName === base" :title="base" @click="chooseExample(base)">
            <img v-if="spriteFor(base)" :src="spriteFor(base)" alt="" draggable="false" loading="lazy" decoding="async" width="34" height="34">
            <span v-else class="item-glyph" aria-hidden="true">◇</span>
            <span class="item-caption">{{ base }}</span>
          </button>
        </div>
        <div v-else-if="classes.length" class="item-options">
          <button v-for="name in classes" :key="name" :class="{ active: itemName === name }" @click="chooseExample(name)">
            {{ name }}
          </button>
        </div>
        <p v-else>
          Это правило отбирает предметы по условиям справа.
        </p>
        <div v-if="bases.length > 1" class="item-gallery-tools">
          <button v-if="command(selected, 'BaseType').startsWith('==')" class="text-button" @click="emit('splitItem')">
            Вынести в отдельное правило
          </button>
          <nav v-if="itemPageCount > 1" class="rule-pagination" aria-label="Страницы предметов">
            <button type="button" aria-label="Предыдущие предметы" :disabled="itemPage === 0" @click="itemPage -= 1">
              ‹
            </button>
            <span>{{ itemPage + 1 }} / {{ itemPageCount }}</span>
            <button type="button" aria-label="Следующие предметы" :disabled="itemPage + 1 >= itemPageCount" @click="itemPage += 1">
              ›
            </button>
          </nav>
        </div>
      </div>
    </div>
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
import type { useStudioDocument } from '../use-studio-document.ts';
import type { useRuleLibrary } from '../use-rule-library.ts';
import type { useDropScene } from '../use-drop-scene.ts';
import type { useStudioPrices } from '../use-studio-prices.ts';

import { computed, ref } from 'vue';
import { command, conditions, marketGroup } from '#filter/studio';
import { colorFields, namedColor, paint, rgb } from '../studio-look.ts';
import { formatPrice, moneyIcons } from '../use-studio-prices.ts';

import VisibilityReason from './VisibilityReason.vue';
import MinimapMarker from '../MinimapMarker.vue';
import MinimapPreview from '../MinimapPreview.vue';

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  library: ReturnType<typeof useRuleLibrary>,
  scene: ReturnType<typeof useDropScene>,
  prices: ReturnType<typeof useStudioPrices>,
}>();

const emit = defineEmits<{ splitItem: [], openMatchedRule: [] }>();
const tab = defineModel<'items' | 'code'>('tab', { required: true });

const {
  connected,
  loading,
  dirty,
  gameFile,
  economyUnit,
  hasFilterImports,
  load,
} = props.files;

const {
  bases,
  classes,
  example,
  itemName,
  itemPage,
  itemPageCount,
  pagedItems,
  selected,
  selectedCode,
} = props.library;

const {
  extracted,
  stage,
  testDrop,
  testName,
  beamReplay,
  sample,
  alertPlaying,
  sceneName,
  itemSprite,
  inferredWaystoneTier,
  inferredGemLevel,
  simulation,
  sceneRule,
  sceneVisible,
  sceneBeam,
  sceneIcon,
  sceneBeamOn,
  sceneIconOn,
  minimapDialog,
  mapSize,
  mapIcon,
  sceneSound,
  spriteFor,
  canPlayAlert,
  price,
  itemMechanic,
  itemCategory,
  description,
  wikiUrl,
  appearanceReason,
  previewStyle,
  playGameAlert,
} = props.scene;

const { marketTime } = props.prices;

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
const fontStatus = ref('');
const customFont = ref(false);
async function loadFont(event: Event) {
  const field = event.target as HTMLInputElement;
  const file = field.files?.[0];
  if (file === undefined)
    return;

  try {
    const face = await new FontFace('LocalPreview', await file.arrayBuffer()).load();

    for (const font of document.fonts) {
      if (font.family === 'LocalPreview')
        document.fonts.delete(font);
    }

    document.fonts.add(face);
    customFont.value = true;
    fontStatus.value = file.name;
  } catch {
    fontStatus.value = 'Не удалось прочитать шрифт';
  }

  field.value = '';
}

function chooseExample(name: string): void {
  testDrop.value = false;
  testName.value = '';
  example.value = name;
}
</script>
