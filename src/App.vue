<template>
  <header class="topbar">
    <div class="identity">
      <span class="logomark" aria-hidden="true"><i></i><i></i><i></i></span><strong>Loot Studio</strong>
    </div>
    <div class="session">
      <i></i>{{ connected ? 'Локальный режим' : 'Режим файла' }}
    </div>
    <code class="build-hash" title="Хеш сборки Loot Studio">{{ buildHash }}</code>
    <dl v-if="economy" class="market-rates" :title="`poe.ninja · ${market?.league} · ${marketTime}`" aria-label="Рыночные курсы">
      <div v-for="rate in marketRates" :key="`${rate.from}-${rate.to}`">
        <dt class="money">
          {{ rate.prefix }}1 <img :src="moneyIcons[rate.from]" :alt="rate.from" :title="rate.from" width="16" height="16">
        </dt>
        <dd class="money">
          {{ formatPrice(rate.amount) }} <img :src="moneyIcons[rate.to]" :alt="rate.to" :title="rate.to" width="16" height="16">
        </dd>
      </div>
    </dl>
    <div class="top-actions">
      <input ref="fileInput" type="file" accept=".filter,text/plain" hidden @change="importFilter">
      <button class="button subtle" @click="fileInput?.click()">
        Импорт
      </button>
      <button class="button" aria-haspopup="dialog" @click="openValidation">
        Проверить синтаксис
      </button>
      <button class="button" @click="exportFilter">
        Экспорт
      </button>
      <button class="button primary" :disabled="!connected || saving || loading" @click="save">
        {{ saving ? 'Записываю…' : 'Сохранить в игру' }}
      </button>
    </div>
  </header>

  <main class="workspace" :data-pane="mobilePane">
    <nav class="workspace-nav segmented full" aria-label="Области редактора">
      <button type="button" :class="{ active: mobilePane === 'library' }" :aria-pressed="mobilePane === 'library'" @click="mobilePane = 'library'">
        Правила
      </button>
      <button type="button" :class="{ active: mobilePane === 'editor' }" :aria-pressed="mobilePane === 'editor'" @click="mobilePane = 'editor'">
        Сцена
      </button>
      <button type="button" :class="{ active: mobilePane === 'properties' }" :aria-pressed="mobilePane === 'properties'" :disabled="!selected" @click="mobilePane = 'properties'">
        Свойства
      </button>
    </nav>
    <aside class="sidebar workspace-pane" tabindex="0" aria-label="Библиотека правил">
      <div class="section-head">
        <h2>Библиотека правил</h2>
        <button class="square" title="Добавить правило" aria-label="Добавить правило" @click="addRule">
          ＋
        </button>
      </div>
      <label class="search"><span aria-hidden="true">⌕</span><input v-model="query" type="search" placeholder="Найти предмет" aria-label="Поиск по предмету" @input="rulePage = 0; categoryPanel = undefined"></label>
      <div class="library-browser" :class="{ 'is-browsing': categoryPanel && !query }">
        <nav class="library-filters" aria-label="Категории правил">
          <div class="library-nav-tabs" role="group" aria-label="Раздел библиотеки">
            <button type="button" :aria-pressed="libraryCategory === 'all' && !query && !categoryPanel" @click="chooseCategory('all')">
              Все правила
            </button>
            <button v-if="marketPoolOptions.length" type="button" :aria-expanded="categoryPanel === 'pools'" aria-controls="library-mechanics" @click="categoryPanel = categoryPanel === 'pools' ? undefined : 'pools'">
              Механики <span aria-hidden="true">{{ categoryPanel === 'pools' ? '▴' : '▾' }}</span>
            </button>
            <button v-if="staticGroups.length" type="button" :aria-expanded="categoryPanel === 'static'" aria-controls="library-static" @click="categoryPanel = categoryPanel === 'static' ? undefined : 'static'">
              Статические <span aria-hidden="true">{{ categoryPanel === 'static' ? '▴' : '▾' }}</span>
            </button>
          </div>
          <button class="library-all" type="button" :aria-pressed="libraryCategory === 'all' && !query" @click="chooseCategory('all')">
            <span>Все правила</span><small>{{ document.rules.length }}</small>
          </button>
          <div id="library-mechanics" :class="{ 'category-open': categoryPanel === 'pools' }" class="library-category-sections" aria-label="Рыночные механики">
            <section v-for="section in marketSections" :key="section.label" :aria-label="section.label">
              <h3>{{ section.label }}</h3>
              <div class="library-category-grid">
                <button v-for="pool in section.pools" :key="pool" type="button" :aria-pressed="libraryCategory === `pool:${pool}` && !query" @click="chooseCategory(`pool:${pool}`)">
                  <span>{{ poolLabels[pool] ?? pool }}</span><small>{{ poolCounts.get(pool) ?? 0 }}</small>
                </button>
              </div>
            </section>
          </div>
          <section id="library-static" :class="{ 'category-open': categoryPanel === 'static' }" class="library-category-sections" aria-label="Статические правила">
            <h3>Статические правила</h3>
            <div class="library-category-grid">
              <button v-for="group in staticGroups" :key="group.name" type="button" :aria-pressed="libraryCategory === `static:${group.name}` && !query" @click="chooseCategory(`static:${group.name}`)">
                <span>{{ group.name }}</span><small>{{ group.count }}</small>
              </button>
            </div>
          </section>
        </nav>
        <section class="library-results" aria-label="Правила выбранной категории">
          <div class="rules-head">
            <div>
              <p class="library-results-label">
                Список правил
              </p><h2>{{ libraryResultsTitle }}</h2>
            </div>
            <div class="library-result-actions">
              <span>{{ visibleRules.length }}</span>
              <button v-if="economy && libraryCategory.startsWith('pool:')" class="text-button" type="button" @click="openEconomy">
                Цены
              </button>
            </div>
          </div>
          <div v-if="libraryCategory.startsWith('pool:')" class="library-tier-panel">
            <div class="library-tiers" role="group" aria-label="Тиры выбранной механики">
              <button type="button" :aria-pressed="activeGroup === `pool:${marketPool}` && !query" @click="selectGroup(`pool:${marketPool}`)">
                Все
              </button>
              <button v-for="group in marketGroups" :key="group.name" type="button" :title="`${group.count} правил`" :aria-pressed="activeGroup === group.name && !query" @click="selectGroup(group.name)">
                {{ group.name.split(' · ')[1] }}
              </button>
            </div>
          </div>
          <div class="rules-list">
            <button v-for="rule in pagedRules" :key="rule.id" class="rule-row" :class="{ chosen: rule.id === selectedId }" :aria-pressed="rule.id === selectedId" :title="ruleName(rule)" @click="pickRule(rule)">
              <i :style="{ background: paint(rgb(rule, 'SetBorderColor')) }"></i>
              <span><strong>{{ ruleName(rule) }}</strong><small>{{ ruleSummary(rule) }}</small></span>
              <b>{{ document.rules.indexOf(rule) + 1 }}</b>
            </button>
            <p v-if="!visibleRules.length" class="empty">
              Ничего не найдено.
            </p>
          </div>
          <nav v-if="rulePageCount > 1" class="rule-pagination" aria-label="Страницы правил">
            <button type="button" :disabled="currentRulePage === 0" aria-label="Предыдущая страница" @click="rulePage = currentRulePage - 1">
              ‹
            </button>
            <span aria-live="polite">{{ currentRulePage + 1 }} / {{ rulePageCount }}</span>
            <button type="button" :disabled="currentRulePage + 1 >= rulePageCount" aria-label="Следующая страница" @click="rulePage = currentRulePage + 1">
              ›
            </button>
          </nav>
        </section>
      </div>
    </aside>

    <section class="editor workspace-pane" tabindex="0" aria-label="Карточка предмета">
      <div v-if="selected" class="preview card">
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
            <a v-else-if="wikiUrl" :href="wikiUrl" target="_blank" rel="noopener noreferrer" class="item-wiki">О предмете в PoE 2 Wiki ↗</a>
          </div>
          <div class="item-price" :title="price ? `Снимок poe.ninja · ${marketTime}` : undefined">
            <span>{{ testDrop && sample.stack > 1 ? 'Цена стопки' : 'Цена за штуку' }}</span>
            <strong v-if="price" class="money">
              {{ formatPrice(price.amount) }} <img :src="moneyIcons[economyUnit]" alt="" width="16" height="16"> {{ economyUnit }}
            </strong>
            <strong v-else>Нет котировки</strong>
            <small v-if="price && economyUnit !== 'Divine'">{{ formatPrice(price.divines) }} Divine</small>
          </div>
          <p class="item-rule">
            <i :style="{ background: sceneRule ? paint(rgb(sceneRule, 'SetBorderColor')) : undefined }" aria-hidden="true"></i>
            <span :title="appearanceReason">{{ appearanceReason }}</span>
            <button v-if="testDrop && simulation?.rule.id" class="text-button" @click="openMatchedRule">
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
          <label class="drop-name">Предмет<input v-model="testName" type="text" :placeholder="itemName"></label>
          <details>
            <summary>Параметры предмета</summary>
            <div class="field-grid drop-fields">
              <label>Класс<input v-model="sample.itemClass" type="text" :placeholder="classes[0] || 'Например, Waystones'"></label>
              <label>Редкость<select v-model="sample.rarity"><option>Normal</option><option>Magic</option><option>Rare</option><option>Unique</option></select></label>
              <label>Уровень предмета<input v-model.number="sample.itemLevel" type="number" min="1"></label>
              <label>Уровень зоны<input v-model.number="sample.areaLevel" type="number" min="1"></label>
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
            <span v-if="!sceneVisible" class="drop-off">{{ sceneRule?.enabled ? 'СКРЫТО' : 'ПРАВИЛО ВЫКЛЮЧЕНО' }}</span>
            <div v-if="sceneVisible || !testDrop" class="item-label" :style="previewStyle">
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
            <button v-if="command(selected, 'BaseType').startsWith('==')" class="text-button" @click="splitItem">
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

    <aside v-if="selected" class="properties workspace-pane" tabindex="0" aria-label="Свойства правила">
      <div class="section-head">
        <div>
          <h2>Свойства</h2><p class="kicker">
            Правило {{ selectedIndex + 1 }} из {{ document.rules.length }}
          </p>
        </div>
        <label class="switch" title="Правило активно"><input v-model="selected.enabled" type="checkbox" role="switch" aria-label="Правило активно"><span aria-hidden="true"></span></label>
      </div>
      <div class="property-actions">
        <button title="Выше" :disabled="selectedIndex === 0" @click="move(-1)">
          ↑
        </button><button title="Ниже" :disabled="selectedIndex === document.rules.length - 1" @click="move(1)">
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
    </aside>
  </main>
  <Teleport to="body">
    <dialog ref="minimapDialog" class="card minimap-dialog" aria-labelledby="minimap-title">
      <div class="card-top">
        <h2 id="minimap-title">
          Предпросмотр миникарты
        </h2>
        <button class="text-button" type="button" @click="minimapDialog?.close()">
          Закрыть
        </button>
      </div>
      <MinimapPreview :icon="mapIcon" />
      <div v-if="mapIcon" class="minimap-sizes">
        <div v-for="size in minimapSizes" :key="size.id" :class="{ current: mapSize.id === size.id }">
          <MinimapMarker :shape="mapIcon.shape" :color="mapIcon.color" :size="size.pixels" />
          <span>{{ size.id }} · {{ size.label }}</span>
        </div>
      </div>
      <p v-else>
        Для этого дропа значок не отображается.
      </p>
    </dialog>
    <dialog ref="economyDialog" class="card economy-dialog" aria-labelledby="economy-title">
      <div class="card-top">
        <h2 id="economy-title">
          Цены тиров
        </h2>
        <button class="text-button" type="button" @click="economyDialog?.close()">
          Закрыть
        </button>
      </div>
      <div v-if="economy" class="economy-body">
        <label class="economy-unit">Валюта
          <select v-model="economyUnit">
            <option v-for="unit in units" :key="unit" :disabled="economy.rates[unit] === undefined">{{ unit }}</option>
          </select>
        </label>
        <p>{{ poolLabels[marketPool] ?? marketPool }} · {{ market?.league }} · снимок {{ marketTime }}</p>
        <table class="economy-table">
          <thead>
            <tr>
              <th scope="col">
                Тир
              </th><th scope="col">
                От — до
              </th><th scope="col">
                Медиана
              </th><th scope="col">
                Позиций
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="band in marketBands" :key="band.tier">
              <th scope="row">
                {{ band.tier }}
              </th>
              <td>{{ band.total ? `${formatPrice(convertPrice(band.low))} – ${formatPrice(convertPrice(band.high))}` : '—' }}</td>
              <td>{{ formatPrice(convertPrice(band.median)) }}</td>
              <td>{{ band.total }}</td>
            </tr>
          </tbody>
        </table>
        <p>По котировкам, распределённым по порогам генератора. Суммы указаны в выбранной валюте.</p>
      </div>
    </dialog>
    <dialog ref="validationDialog" class="card syntax-report" aria-labelledby="syntax-title">
      <div class="card-top">
        <div>
          <h2 id="syntax-title">
            Проверка синтаксиса PoE 2
          </h2>
        </div>
        <button class="text-button" @click="validationDialog?.close()">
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
            <button :class="`syntax-${issue.severity}`" @click="showIssue(issue.rule)">
              {{ issue.severity === 'error' ? 'Ошибка' : 'Предупреждение' }} · строка {{ issue.line }}
            </button>
            <span>{{ issue.message }}</span>
            <code v-if="issue.input">{{ issue.input }}</code>
          </li>
        </ol>
      </div>
    </dialog>
    <div v-show="toasts.length" ref="toastLayer" class="toast-layer" popover="manual" aria-label="Уведомления">
      <article v-for="toast in toasts" :key="toast.id" class="toast" :class="`toast-${toast.kind}`">
        <div>
          <p :role="toast.kind === 'error' ? 'alert' : 'status'">
            {{ toast.text }}
          </p>
          <button v-if="toast.report" type="button" class="text-button" @click="openValidation">
            Открыть отчёт
          </button>
        </div>
        <button type="button" class="clear toast-close" aria-label="Закрыть уведомление" @click="dismissToast(toast.id)">
          ×
        </button>
      </article>
    </div>
  </Teleport>
  <dialog ref="confirmDialog" aria-labelledby="confirm-text">
    <form method="dialog">
      <p id="confirm-text">
        {{ confirmText }}
      </p>
      <div class="dialog-actions">
        <button class="button" value="cancel" autofocus>
          Отмена
        </button>
        <button class="button primary" value="confirm">
          Продолжить
        </button>
      </div>
    </form>
  </dialog>
</template>

<script setup lang="ts">
  import type { FilterDocument, Rule } from '#filter/studio';
  import type { Unit } from '#market/economy';
  import type { Market } from '#market/snapshot';
  import type { Drop } from '#studio/drop-preview';
  import { command, conditions, groupOf, marketGroup, parseFilter, setCommand, setConditions, tags, writeFilter } from '#filter/studio';

  import { checkFilter } from '#filter/validate';
  import { findItemQuote, makeEconomy, units } from '#market/economy';
  import { readMarket } from '#market/snapshot';
  import { poolLabels } from '#market/tiers';
  import { previewDrop, previewSound } from '#studio/drop-preview';
  import initialBuildHash from 'virtual:studio-build';
  import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
  import fallback from '../itemFilter/originFilter.filter?raw';
  import chaosIcon from './assets/money/Chaos.webp';
  import divineIcon from './assets/money/Divine.webp';
  import exaltedIcon from './assets/money/Exalted.webp';
  import mirrorIcon from './assets/money/Mirror.webp';
  import MinimapMarker from './MinimapMarker.vue';
  import MinimapPreview from './MinimapPreview.vue';

  import { itemUse } from './studio-item-info.ts';
  import { colorFields, gameColors, gameIcons, groundSprite, hex, minimapSizes, namedColor, paint, rgb } from './studio-look.ts';

  const pages = import.meta.env.MODE === 'pages';
  const priceFormat = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 4 });
  const moneyIcons = { Chaos: chaosIcon, Divine: divineIcon, Exalted: exaltedIcon, Mirror: mirrorIcon };

  const document = ref<FilterDocument>(parseFilter(fallback));
  const savedSource = ref(writeFilter(document.value));
  const revision = ref<string | null>(null);
  const gameFile = ref('');
  const market = ref<Market>();
  const economyDialog = ref<HTMLDialogElement>();
  const economyUnit = ref<Unit>('Chaos');
  const economy = computed(() => market.value ? makeEconomy(market.value) : undefined);
  const chaosPerDivine = computed(() => economy.value?.rates.Chaos === undefined ? undefined : 1 / economy.value.rates.Chaos);
  const exaltedPerDivine = computed(() => economy.value?.rates.Exalted === undefined ? undefined : 1 / economy.value.rates.Exalted);
  const marketRates = computed(() => [
    { from: 'Mirror', to: 'Divine', amount: economy.value?.mirror, prefix: '' },
    { from: 'Divine', to: 'Divine', amount: 1, prefix: '' },
    { from: 'Divine', to: 'Chaos', amount: chaosPerDivine.value, prefix: 'За ' },
    { from: 'Divine', to: 'Exalted', amount: exaltedPerDivine.value, prefix: 'За ' },
  ] as const);
  const marketTime = computed(() => market.value
    ? new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'Asia/Bishkek',
    }).format(new Date(market.value.fetchedAt))
    : '');
  const economyRate = computed(() => economy.value?.rates[economyUnit.value]);
  const iconCatalogue = ref(new Map<string, string>());
  const connected = ref(false);
  const loading = ref(true);
  const saving = ref(false);
  const buildHash = ref(initialBuildHash);
  const validationDialog = ref<HTMLDialogElement>();
  const toastLayer = ref<HTMLElement>();
  const toasts = ref<{ id: number, kind: 'success' | 'error' | 'warning', text: string, report: boolean }[]>([]);
  const toastTimers = new Map<number, number>();
  let nextToastId = 0;
  const query = ref('');
  const activeGroup = ref('Все правила');
  const selectedId = ref(1);
  const tab = ref<'items' | 'code'>('items');
  const inspector = ref<'look' | 'effects' | 'conditions'>('look');
  const mobilePane = ref<'library' | 'editor' | 'properties'>('editor');
  const rulesPerPage = 6;
  const rulePage = ref(0);
  const example = ref('');
  const stage = ref<'dark' | 'light'>('dark');
  const testDrop = ref(false);
  const testName = ref('');
  const beamReplay = ref(0);
  const sample = reactive<Omit<Drop, 'base' | 'gemLevel' | 'waystoneTier' | 'unidentifiedItemTier'> & { gemLevel: number | string, waystoneTier: number | string, unidentifiedItemTier: number | string }>({
    itemClass: '',
    rarity: 'Normal',
    itemLevel: 80,
    areaLevel: 80,
    stack: 1,
    gemLevel: '',
    waystoneTier: '',
    unidentifiedItemTier: '',
    quality: 0,
    sockets: 0,
    identified: false,
  });
  const alertPlaying = ref(false);
  let alertAudio: HTMLAudioElement | undefined;
  const fileInput = ref<HTMLInputElement>();
  const confirmDialog = ref<HTMLDialogElement>();
  const confirmText = ref('');
  const conditionKey = ref('ItemLevel');
  const conditionOperator = ref('>=');
  const conditionValue = ref(80);

  const groups = computed(() => {
    const counts = new Map<string, number>();
    for (const rule of document.value.rules) {
      const name = groupOf(rule);
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }

    return Array.from(counts, ([name, count]) => ({ name, count }));
  });
  const categoryPanel = ref<'pools' | 'static'>();
  const selectedPool = ref('Currency');
  const marketPoolOptions = computed(() => [...new Set(document.value.rules.flatMap((rule) => {
    const group = marketGroup(rule);

    return group ? [group.pool] : [];
  }))]);
  const poolCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const rule of document.value.rules) {
      const market = marketGroup(rule);
      if (market)
        counts.set(market.pool, (counts.get(market.pool) ?? 0) + 1);
    }

    return counts;
  });
  const marketSections = computed(() => {
    const clusters = [
      { label: 'Валюта и материалы', pools: ['Currency', 'Forgemarks', 'Verisium', 'Essences', 'Runes', 'SoulCores'] },
      { label: 'Камни', pools: ['SkillGems', 'SpiritGems', 'SupportGems', 'LineageSupportGems', 'UncutGems'] },
      { label: 'Механики и награды', pools: ['Fragments', 'Abyss', 'Ritual', 'Expedition', 'Delirium', 'Breach', 'Idols'] },
    ];
    const known = new Set(clusters.flatMap(({ pools }) => pools));

    return [
      ...clusters.map(({ label, pools }) => ({ label, pools: pools.filter((pool) => marketPoolOptions.value.includes(pool)) })),
      { label: 'Прочее', pools: marketPoolOptions.value.filter((pool) => !known.has(pool)) },
    ].filter(({ pools }) => pools.length > 0);
  });
  const marketPool = computed({
    get: () => marketPoolOptions.value.includes(selectedPool.value) ? selectedPool.value : marketPoolOptions.value[0] ?? 'Currency',
    set: (pool: string) => {
      selectedPool.value = pool;
    },
  });
  const marketGroups = computed(() => groups.value.filter(({ name }) => {
    if (!name.startsWith('Рынок ·'))
      return false;

    return (name.split(' · ')[2] ?? 'Currency') === marketPool.value;
  }));
  const marketBands = computed(() => economy.value?.pools.get(marketPool.value) ?? []);
  const staticGroups = computed(() => groups.value.filter((group) => !group.name.startsWith('Рынок ·')));
  const libraryCategory = computed(() => {
    const group = activeGroup.value;
    if (group === 'Все правила')
      return 'all';
    if (group.startsWith('pool:'))
      return group;
    if (group.startsWith('Рынок ·'))
      return `pool:${group.split(' · ')[2] ?? 'Currency'}`;

    return `static:${group}`;
  });
  const libraryResultsTitle = computed(() => {
    if (query.value.trim())
      return 'Результаты поиска';
    if (libraryCategory.value.startsWith('static:'))
      return activeGroup.value;
    if (libraryCategory.value.startsWith('pool:')) {
      const pool = poolLabels[marketPool.value] ?? marketPool.value;
      const tier = activeGroup.value.split(' · ')[1];

      return tier ? `${pool} · тир ${tier}` : pool;
    }

    return 'Все правила';
  });
  const visibleRules = computed(() => {
    const search = query.value.trim().toLocaleLowerCase();
    const group = activeGroup.value;

    return document.value.rules.filter((rule) => {
      if (search)
        return [rule.header, ...rule.lines].join(' ').toLocaleLowerCase().includes(search);
      if (group === 'Все правила')
        return true;
      if (group.startsWith('pool:'))
        return marketGroup(rule)?.pool === group.slice(5);

      return groupOf(rule) === group;
    });
  });
  const rulePageCount = computed(() => Math.max(1, Math.ceil(visibleRules.value.length / rulesPerPage)));
  const currentRulePage = computed(() => Math.min(rulePage.value, rulePageCount.value - 1));
  const pagedRules = computed(() => visibleRules.value.slice(
    currentRulePage.value * rulesPerPage,
    (currentRulePage.value + 1) * rulesPerPage,
  ));
  const selected = computed(() => document.value.rules.find((rule) => rule.id === selectedId.value));
  const bases = computed(() => selected.value ? tags(selected.value, 'BaseType') : []);
  const itemsPerPage = 8;
  const itemPage = ref(0);
  const itemPageCount = computed(() => Math.max(1, Math.ceil(bases.value.length / itemsPerPage)));
  const pagedItems = computed(() => bases.value.slice(itemPage.value * itemsPerPage, (itemPage.value + 1) * itemsPerPage));
  const classes = computed(() => selected.value ? tags(selected.value, 'Class') : []);
  const itemName = computed(() => example.value || bases.value[0] || classes.value[0] || 'Предмет по условиям');
  const source = computed(() => writeFilter(document.value));
  const hasFilterImports = computed(() => /^\s*Import\s/mu.test(source.value));
  const syntaxIssues = computed(() => checkFilter(source.value));
  const syntaxErrors = computed(() => syntaxIssues.value.filter((issue) => issue.severity === 'error').length);
  const syntaxWarnings = computed(() => syntaxIssues.value.length - syntaxErrors.value);
  const dirty = computed(() => source.value !== savedSource.value);
  const fontSize = computed(() => selected.value ? Number(command(selected.value, 'SetFontSize')) || 32 : 32);
  const beam = computed(() => selected.value ? command(selected.value, 'PlayEffect').split(/\s+/u) : []);
  const minimap = computed(() => selected.value ? command(selected.value, 'MinimapIcon').split(/\s+/u) : []);
  const soundCommand = computed(() => selected.value && command(selected.value, 'PlayAlertSoundPositional')
    ? 'PlayAlertSoundPositional'
    : 'PlayAlertSound');
  const sound = computed(() => selected.value ? command(selected.value, soundCommand.value).split(/\s+/u) : []);
  const sceneName = computed(() => testDrop.value ? testName.value || itemName.value : itemName.value);
  const itemSprite = computed(() => spriteFor(sceneName.value));
  const inferredWaystoneTier = computed(() => Number(/Waystone \(Tier (\d+)\)/u.exec(sceneName.value)?.[1] ?? 0));
  const inferredGemLevel = computed(() => selected.value ? Number(/^==\s+(\d+)$/u.exec(command(selected.value, 'GemLevel'))?.[1] ?? 0) : 0);
  const simulation = computed(() => testDrop.value
    ? previewDrop(document.value.rules, {
      ...sample,
      base: sceneName.value,
      itemClass: sample.itemClass || (inferredWaystoneTier.value > 0 ? 'Waystones' : classes.value[0] ?? ''),
      gemLevel: sample.gemLevel === '' ? inferredGemLevel.value : Number(sample.gemLevel),
      unidentifiedItemTier: sample.unidentifiedItemTier === '' ? 0 : Number(sample.unidentifiedItemTier),
      waystoneTier: sample.waystoneTier === '' ? inferredWaystoneTier.value : Number(sample.waystoneTier),
    })
    : undefined);
  const sceneRule = computed(() => simulation.value?.rule ?? selected.value);
  const sceneVisible = computed(() => sceneRule.value?.enabled === true && /^Show\b/u.test(sceneRule.value.header));
  const sceneBeam = computed(() => sceneRule.value ? command(sceneRule.value, 'PlayEffect').split(/\s+/u) : []);
  const sceneIcon = computed(() => sceneRule.value ? command(sceneRule.value, 'MinimapIcon').split(/\s+/u) : []);
  const sceneBeamOn = computed(() => Boolean(sceneBeam.value[0]) && sceneBeam.value[0] !== 'None');
  const sceneIconOn = computed(() => Boolean(sceneIcon.value[2]) && sceneIcon.value[0] !== '-1');
  const minimapDialog = ref<HTMLDialogElement>();
  const mapSize = computed(() => minimapSizes.find(({ id }) => id === sceneIcon.value[0]) ?? minimapSizes[1]);
  const mapIcon = computed(() => sceneVisible.value && sceneIconOn.value
    ? { shape: sceneIcon.value[2], color: sceneIcon.value[1] === 'White' ? '#dfedf1' : namedColor(sceneIcon.value[1]), pixels: mapSize.value.pixels }
    : undefined);

  const sceneSound = computed(() => sceneRule.value ? previewSound(sceneRule.value) : { label: 'Нет', volume: 0, id: undefined });
  const canPlayAlert = computed(() => {
    const { id, volume } = sceneSound.value;

    return !pages && id !== undefined && Number.isInteger(id) && id >= 1 && id <= 16 && volume > 0;
  });
  watch([sceneName, () => sceneSound.value.id, () => sceneSound.value.volume, sceneVisible], stopGameAlert);
  watch([sceneName, sceneBeam], () => {
    beamReplay.value = 0;
  });
  const selectedIndex = computed(() => document.value.rules.findIndex((rule) => rule.id === selectedId.value));
  const league = computed(() => /# League: (.+?) \|/u.exec(source.value)?.[1] || 'Локальный фильтр');
  const itemQuote = computed(() => {
    const snapshot = market.value;
    const rule = sceneRule.value;
    if (!rule || !snapshot || snapshot.league !== league.value)
      return undefined;

    const configured = /^==\s+(\d+)$/u.exec(command(rule, 'GemLevel'))?.[1];
    const level = testDrop.value && sample.gemLevel !== '' ? Number(sample.gemLevel) : configured === undefined ? undefined : Number(configured);

    return findItemQuote({ quotes: snapshot.quotes, name: sceneName.value, gemLevel: level });
  });
  const price = computed(() => {
    if (!itemQuote.value || !market.value)
      return undefined;

    const divines = itemQuote.value.divines * (testDrop.value ? Math.max(1, Number(sample.stack) || 1) : 1);

    return { amount: convertPrice(divines), divines };
  });
  const itemMechanic = computed(() => {
    const rule = sceneRule.value;
    const pool = (rule ? marketGroup(rule)?.pool : undefined) ?? itemQuote.value?.category;

    return pool && pool !== 'Currency' ? poolLabels[pool] ?? pool : '';
  });
  const itemCategory = computed(() => {
    if (itemQuote.value?.category === 'Currency')
      return 'Stackable Currency';
    if (itemQuote.value?.category === 'UncutGems')
      return 'Неогранённый камень';
    if (itemQuote.value?.category === 'Forgemarks')
      return 'Материал перековки';
    if (itemQuote.value?.category === 'Ritual')
      return sceneName.value.startsWith('Omen of ') ? 'Знамение' : 'Награда Ритуала';
    if (itemQuote.value?.category === 'Verisium')
      return 'Материал рунического ремесла';
    const rule = sceneRule.value;

    return rule ? tags(rule, 'Class')[0] || (itemMechanic.value ? 'Награда механики' : groupOf(rule)) : 'Проверка дропа';
  });
  const description = computed(() => itemUse(sceneName.value));
  const wikiUrl = computed(() => itemQuote.value || bases.value.includes(sceneName.value)
    ? `https://www.poe2wiki.net/wiki/${encodeURIComponent(sceneName.value.replaceAll(' ', '_'))}`
    : undefined);
  const appearanceReason = computed(() => {
    const rule = sceneRule.value;
    if (!rule?.id)
      return 'Оформление по умолчанию';
    const market = marketGroup(rule);
    const order = document.value.rules.findIndex(({ id }) => id === rule.id) + 1;
    const size = command(rule, 'SetFontSize') || '32';
    const reason = market
      ? `Цвет задаёт рыночный тир ${market.tier} в пуле «${poolLabels[market.pool] ?? market.pool}»`
      : `Палитра из правила «${ruleCategory(rule)}»`;

    return `${reason} · правило №${order} · ${size}`;
  });
  const selectedCode = computed(() => selected.value
    ? writeFilter({ preamble: [], rules: [selected.value] }).trimEnd()
    : '');
  const previewStyle = computed(() => {
    const rule = sceneRule.value;
    if (!rule)
      return {};

    return {
      color: paint(rgb(rule, 'SetTextColor')),
      borderColor: paint(rgb(rule, 'SetBorderColor')),
      backgroundColor: paint(rgb(rule, 'SetBackgroundColor')),
      fontSize: `${(Number(command(rule, 'SetFontSize')) || 32) * 0.65}px`,
    };
  });

  function dismissToast(id: number): void {
    const timer = toastTimers.get(id);
    if (timer !== undefined)
      window.clearTimeout(timer);
    toastTimers.delete(id);
    toasts.value = toasts.value.filter((toast) => toast.id !== id);
  }

  function notify(kind: 'success' | 'error' | 'warning', text: string, report = false): void {
    const duplicate = toasts.value.find((toast) => toast.kind === kind && toast.text === text);
    if (duplicate)
      dismissToast(duplicate.id);
    if (toasts.value.length >= 4)
      dismissToast(toasts.value[0].id);
    nextToastId += 1;
    const id = nextToastId;
    toasts.value.push({ id, kind, text, report });
    toastTimers.set(id, window.setTimeout(() => dismissToast(id), kind === 'success' ? 4800 : 9000));
  }

  function openEconomy(): void {
    const dialog = economyDialog.value;
    if (dialog && !dialog.open)
      dialog.showModal();
  }

  function formatPrice(amount: number | undefined): string {
    return amount === undefined ? '—' : priceFormat.format(amount);
  }

  function convertPrice(divines: number | undefined): number | undefined {
    const rate = economyRate.value;

    return divines === undefined || rate === undefined ? undefined : divines / rate;
  }

  function openValidation(): void {
    const dialog = validationDialog.value;
    if (dialog && !dialog.open)
      dialog.showModal();
  }

  watch(() => toasts.value.length, (count) => {
    const layer = toastLayer.value;
    if (!layer || typeof layer.showPopover !== 'function')
      return;
    const open = layer.matches(':popover-open');
    if (count > 0 && !open)
      layer.showPopover();
    if (count === 0 && open)
      layer.hidePopover();
  }, { flush: 'post' });

  import.meta.hot?.on('studio:build', (hash: unknown) => {
    if (typeof hash === 'string')
      buildHash.value = hash;
  });

  function chooseExample(name: string): void {
    testName.value = '';
    example.value = name;
  }

  function openMatchedRule(): void {
    const rule = document.value.rules.find((entry) => entry.id === simulation.value?.rule.id);
    if (!rule)
      return;
    const name = sceneName.value;
    activeGroup.value = 'Все правила';
    query.value = '';
    selectRule(rule, name);
    testName.value = '';
  }

  function stopGameAlert(): void {
    alertAudio?.pause();
    alertAudio = undefined;
    alertPlaying.value = false;
  }

  async function playGameAlert(): Promise<void> {
    const { id, volume } = sceneSound.value;
    if (!canPlayAlert.value || id === undefined)
      return;

    stopGameAlert();
    const file = String(id).padStart(2, '0');
    const audio = new Audio(`${import.meta.env.BASE_URL}game-alerts/${file}.wav`);
    audio.volume = Math.min(volume, 300) / 300;
    audio.addEventListener('ended', () => {
      if (alertAudio === audio)
        stopGameAlert();
    }, { once: true });
    alertAudio = audio;
    alertPlaying.value = true;
    try {
      await audio.play();
    } catch {
      if (alertAudio !== audio)
        return;
      stopGameAlert();
      notify('error', `Не удалось проиграть игровой звук №${id}. Проверь локальную копию файла.`);
    }
  }

  function setGameSound(id: string): void {
    const rule = selected.value;
    if (!rule)
      return;
    const key = soundCommand.value;
    setCommand(rule, 'CustomAlertSound', '');
    setCommand(rule, 'CustomAlertSoundOptional', '');
    setCommand(rule, key === 'PlayAlertSound' ? 'PlayAlertSoundPositional' : 'PlayAlertSound', '');
    setCommand(rule, key, id === '' ? 'None' : `${id} ${sound.value[1] || '100'}`);
  }

  function selectRule(rule: Rule, name = ''): void {
    selectedId.value = rule.id;
    const index = visibleRules.value.findIndex((entry) => entry.id === rule.id);
    if (index >= 0)
      rulePage.value = Math.floor(index / rulesPerPage);
    const names = tags(rule, 'BaseType');
    example.value = name || (names.includes('Divine Orb') ? 'Divine Orb' : '');
    itemPage.value = Math.max(0, Math.floor(names.indexOf(example.value) / itemsPerPage));
  }

  function ruleName(rule: Rule): string {
    const names = tags(rule, 'BaseType');
    const term = query.value.trim().toLocaleLowerCase();

    return (term ? names.find((name) => name.toLocaleLowerCase().includes(term)) : undefined)
      ?? names[0] ?? tags(rule, 'Class')[0] ?? conditions(rule)[0] ?? 'Без условий';
  }

  function ruleCategory(rule: Rule): string {
    const market = marketGroup(rule);

    return market ? `${poolLabels[market.pool] ?? market.pool} · ${market.tier}` : groupOf(rule);
  }

  function ruleSummary(rule: Rule): string {
    if (!rule.enabled)
      return 'Выключено';
    const stack = /^>=\s*(\d+)$/u.exec(command(rule, 'StackSize'))?.[1];
    const market = marketGroup(rule);
    const category = market && libraryCategory.value === `pool:${market.pool}` && !query.value
      ? `Тир ${market.tier}`
      : ruleCategory(rule);

    return stack ? `${category} · стопка от ${stack}` : category;
  }

  function chooseCategory(category: string): void {
    if (category.startsWith('pool:')) {
      marketPool.value = category.slice(5);
      categoryPanel.value = undefined;
      selectGroup(category);

      return;
    }

    categoryPanel.value = undefined;
    selectGroup(category === 'all' ? 'Все правила' : category.slice(7));
  }

  function pickRule(rule: Rule): void {
    selectRule(rule, query.value.trim() ? ruleName(rule) : '');
    mobilePane.value = 'editor';
  }

  function selectGroup(name: string): void {
    activeGroup.value = name;
    query.value = '';
    rulePage.value = 0;
    const rule = visibleRules.value[0];
    if (rule)
      selectRule(rule);
  }

  function setDocument(text: string): void {
    const next = parseFilter(text);
    document.value = next;
    activeGroup.value = 'Все правила';
    query.value = '';
    rulePage.value = 0;
    const first = next.rules.find((rule) => tags(rule, 'BaseType').includes('Divine Orb')) ?? next.rules[0];
    if (first)
      selectRule(first);
  }

  function responseRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function spriteFor(name: string): string | undefined {
    const filename = iconCatalogue.value.get(name);

    return filename === undefined
      ? groundSprite(name)
      : `${import.meta.env.BASE_URL}item-icons/${filename}`;
  }

  async function loadIcons(): Promise<void> {
    const response = await fetch(`${import.meta.env.BASE_URL}item-icons/index.json`, { cache: 'no-store' });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
      return;
    const catalogue: unknown = await response.json();
    if (!responseRecord(catalogue))
      return;

    const validated = new Map<string, string>();
    for (const [name, filename] of Object.entries(catalogue)) {
      if (typeof filename === 'string' && /^[a-f0-9]{20}\.(?:webp|png|jpe?g|avif)$/u.test(filename))
        validated.set(name, filename);
    }
    iconCatalogue.value = validated;
  }

  async function readResponse(response: Response): Promise<Record<string, unknown>> {
    const data: unknown = await response.json();
    if (!responseRecord(data))
      throw new Error('Ответ локального редактора не распознан.');
    if (!response.ok) {
      throw new Error('error' in data && typeof data.error === 'string' ? data.error : 'Операция не выполнена.');
    }

    return data;
  }

  function confirmAction(text: string): Promise<boolean> {
    const dialog = confirmDialog.value;
    if (!dialog || dialog.open)
      return Promise.resolve(false);
    confirmText.value = text;
    dialog.returnValue = '';

    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
      dialog.showModal();
    });
  }

  async function load(mode: 'manual' | 'initial' | 'auto' = 'manual'): Promise<void> {
    const automatic = mode === 'auto';
    if (automatic && (!connected.value || loading.value || saving.value || dirty.value || window.document.hidden))
      return;
    if (mode === 'manual' && dirty.value && !await confirmAction('Перечитать файл и отбросить правки в редакторе?'))
      return;
    const previousRevision = revision.value;
    if (!automatic)
      loading.value = true;
    try {
      const response = await fetch('/api/local-filter', { cache: 'no-store' });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        if (!automatic)
          connected.value = false;

        return;
      }
      const data = await readResponse(response);
      if (typeof data.source !== 'string' || typeof data.file !== 'string'
        || (data.revision !== null && typeof data.revision !== 'string')) {
        throw new Error('Файл редактора не распознан.');
      }
      if (automatic && (loading.value || saving.value || dirty.value || revision.value !== previousRevision))
        return;
      const nextMarket = data.market === null || data.market === undefined ? undefined : readMarket(data.market);
      if (!automatic) {
        setDocument(data.source);
      } else if (data.revision !== previousRevision) {
        const current = selected.value;
        const currentName = example.value;
        const next = parseFilter(data.source);
        const matching = current && next.rules.find((rule) => rule.header === current.header
          && conditions(rule).join('\n') === conditions(current).join('\n'));
        document.value = next;
        const nextRule = matching ?? visibleRules.value[0] ?? next.rules[0];
        if (nextRule)
          selectRule(nextRule, matching ? currentName : '');
      }
      savedSource.value = source.value;
      revision.value = data.revision;
      gameFile.value = data.file;
      const previousLeague = market.value?.league;
      if (!automatic || market.value?.fetchedAt !== nextMarket?.fetchedAt)
        market.value = nextMarket;
      if (previousLeague !== market.value?.league && economy.value)
        economyUnit.value = economy.value.preferred;
      connected.value = true;
      if (mode === 'manual')
        notify('success', 'Файл перечитан с диска.');
    } catch (failure) {
      if (!automatic)
        notify('error', failure instanceof Error ? failure.message : 'Файл игры не удалось открыть.');
    } finally {
      if (!automatic)
        loading.value = false;
    }
  }

  async function loadPublishedFilter(): Promise<void> {
    const base = import.meta.env.BASE_URL;
    try {
      const [filterResponse, marketResponse] = await Promise.all([
        fetch(`${base}let_me_in.filter`),
        fetch(`${base}market.json`),
      ]);
      if (!filterResponse.ok || !marketResponse.ok)
        throw new Error('Не удалось загрузить опубликованный фильтр и цены.');
      const [text, snapshot] = await Promise.all([
        filterResponse.text(),
        marketResponse.json().then(readMarket),
      ]);
      if (dirty.value === false) {
        setDocument(text);
        savedSource.value = source.value;
      }
      market.value = snapshot;
      if (economy.value)
        economyUnit.value = economy.value.preferred;
    } catch {
      notify('error', 'Не удалось загрузить опубликованный фильтр и цены.');
    } finally {
      loading.value = false;
    }
  }

  function refreshLocalFilter(): void {
    void load('auto');
  }

  function showIssue(block: number): void {
    const rule = document.value.rules[block - 1];
    if (!rule)
      return;
    activeGroup.value = 'Все правила';
    query.value = '';
    pickRule(rule);
    tab.value = 'code';
    inspector.value = 'conditions';
    validationDialog.value?.close();
  }

  function preflight(): boolean {
    if (syntaxErrors.value > 0)
      notify('error', 'Исправь ошибки синтаксиса перед сохранением или экспортом.', true);
    else if (syntaxWarnings.value > 0)
      notify('warning', `Предупреждений синтаксиса: ${syntaxWarnings.value}.`, true);

    return syntaxErrors.value === 0;
  }

  async function save(): Promise<void> {
    const text = source.value;
    if (!preflight() || saving.value || !connected.value)
      return;

    saving.value = true;
    try {
      const result = await readResponse(await fetch('/api/local-filter', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: text, revision: revision.value }),
      }));
      if (typeof result.revision !== 'string')
        throw new Error('Проверь запись файла на диске.');
      revision.value = result.revision;
      savedSource.value = text;
      notify('success', 'Записано в папку игры. Обнови фильтр в PoE 2.');
    } catch (failure) {
      notify('error', failure instanceof Error ? failure.message : 'Не удалось сохранить.');
    } finally {
      saving.value = false;
    }
  }

  function exportFilter(): void {
    if (!preflight())
      return;
    const url = URL.createObjectURL(new Blob([source.value], { type: 'text/plain;charset=utf-8' }));
    const link = window.document.createElement('a');
    link.href = url;
    link.download = 'let_me_in.filter';
    link.click();
    notify('success', 'Фильтр подготовлен к скачиванию.');
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importFilter(event: Event): Promise<void> {
    if (!(event.target instanceof HTMLInputElement))
      return;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || (dirty.value && !await confirmAction('Заменить черновик импортированным фильтром?')))
      return;
    try {
      const text = await file.text();
      if (parseFilter(text).rules.length === 0) {
        notify('error', 'В файле не найдено ни одного блока Show или Hide.');

        return;
      }
      setDocument(text);
      if (preflight())
        notify('success', `Открыт ${file.name}.`);
    } catch {
      notify('error', 'Не удалось открыть выбранный файл.');
    }
  }

  function addRule(): void {
    const id = Math.max(0, ...document.value.rules.map((rule) => rule.id)) + 1;
    const rule: Rule = {
      id,
      header: 'Show # Пользовательское правило',
      enabled: true,
      lines: ['BaseType == "Divine Orb"', 'SetFontSize 36', 'SetBorderColor 225 180 84 255'],
    };
    document.value.rules.unshift(rule);
    selectGroup('Все правила');
    selectRule(rule);
  }

  async function copyToGroup(): Promise<void> {
    const rule = selected.value;
    if (!rule)
      return;
    const targets = document.value.rules.filter((entry) => entry.id !== rule.id && groupOf(entry) === groupOf(rule));
    if (!targets.length || !await confirmAction(`Применить оформление ещё к ${targets.length} правилам группы «${groupOf(rule)}»?`))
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
    if (!rule || !match || bases.value.length < 2 || !bases.value.includes(name))
      return;
    const id = Math.max(0, ...document.value.rules.map((entry) => entry.id)) + 1;
    const copy = { ...rule, id, lines: [...rule.lines] };
    setCommand(copy, 'BaseType', `== "${name}"`);
    setCommand(rule, 'BaseType', `== ${bases.value.filter((base) => base !== name).map((base) => `"${base}"`).join(' ')}`);
    document.value.rules.splice(selectedIndex.value, 0, copy);
    selectRule(copy, name);
  }

  function duplicate(): void {
    const rule = selected.value;
    if (!rule)
      return;
    const id = Math.max(0, ...document.value.rules.map((entry) => entry.id)) + 1;
    const copy = { ...rule, id, lines: [...rule.lines] };
    document.value.rules.splice(selectedIndex.value, 0, copy);
    selectRule(copy);
  }

  function move(direction: number): void {
    const index = selectedIndex.value;
    const rule = selected.value;
    if (!rule || index + direction < 0 || index + direction >= document.value.rules.length)
      return;
    document.value.rules.splice(index, 1);
    document.value.rules.splice(index + direction, 0, rule);
  }

  async function removeRule(): Promise<void> {
    const previous = selectedIndex.value;
    if (!selected.value || !await confirmAction('Удалить выбранное правило из черновика?'))
      return;
    document.value.rules.splice(previous, 1);
    const next = document.value.rules[Math.min(previous, document.value.rules.length - 1)];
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
    if (!selected.value)
      return;
    selected.value.header = selected.value.header.replace(/^(Show|Hide)\b/u, value);
  }

  function patch(key: string, value: string): void {
    if (selected.value)
      setCommand(selected.value, key, value);
  }

  function updateColor(key: string, value: string): void {
    if (!selected.value)
      return;
    const channels = rgb(selected.value, key);
    for (let index = 0; index < 3; index += 1) channels[index] = Number.parseInt(value.slice(index * 2 + 1, index * 2 + 3), 16);
    patch(key, channels.join(' '));
  }

  function updateAlpha(key: string, event: Event): void {
    const control = event.target;
    if (!selected.value || !(control instanceof HTMLInputElement))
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
    if (!selected.value)
      return;
    const line = `${conditionKey.value} ${conditionOperator.value} ${conditionValue.value}`;
    editConditions([...conditions(selected.value), line].join('\n'));
  }

  function warnBeforeLeaving(event: BeforeUnloadEvent): void {
    if (dirty.value)
      event.preventDefault();
  }

  let refreshInterval: number | undefined;
  onMounted(() => {
    window.addEventListener('beforeunload', warnBeforeLeaving);
    if (pages) {
      void loadPublishedFilter();
      return;
    }
    window.addEventListener('focus', refreshLocalFilter);
    refreshInterval = window.setInterval(refreshLocalFilter, 10_000);
    void load('initial');
    void loadIcons().catch((failure: unknown) => {
      console.warn('Не удалось прочитать локальные иконки:', failure);
    });
  });
  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    window.removeEventListener('focus', refreshLocalFilter);
    window.clearInterval(refreshInterval);
    for (const timer of toastTimers.values()) window.clearTimeout(timer);
    stopGameAlert();
  });
</script>
