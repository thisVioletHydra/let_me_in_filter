<template>
  <section class="tablet-page" aria-labelledby="tablet-mods-title">
    <header>
      <div><small>PATH OF EXILE 2　/　1.0</small><h1 id="tablet-mods-title">Таблички</h1></div>
      <button class="back" @click="emit('back')">← Все предметы</button>
    </header>
    <p class="note">{{ data.note }}</p>
    <div class="prices">
      <h2>Цены по типам табличек</h2>
      <p class="note">{{ data.typePricesNote }}</p>
      <ul>
        <li v-for="type in data.typePrices" :key="type.name"><span>{{ type.name }}</span><strong>{{ type.divine }} Div</strong></li>
      </ul>
    </div>
    <div class="columns">
      <div>
        <h2>Префиксы</h2>
        <ol>
          <li v-for="mod in data.prefixes" :key="mod.name"><strong>{{ mod.name }}</strong> <span class="roll">{{ mod.roll }}</span><span class="why">{{ mod.why }}</span></li>
        </ol>
      </div>
      <div>
        <h2>Суффиксы</h2>
        <ol>
          <li v-for="mod in data.suffixes" :key="mod.name"><strong>{{ mod.name }}</strong> <span class="roll">{{ mod.roll }}</span><span class="why">{{ mod.why }}</span></li>
        </ol>
      </div>
    </div>
    <p class="sources">Обновлено {{ data.updated }} · Источники:
      <template v-for="(source, i) in data.sources" :key="source.url">
        <span v-if="i">, </span><a :href="source.url" target="_blank" rel="noopener">{{ source.title }} ↗</a>
      </template>
    </p>
  </section>
</template>

<script setup lang="ts">
import data from '../../data/tablet-mods.json';

const emit = defineEmits<{ back: [] }>();
</script>

<style scoped>
.tablet-page { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: radial-gradient(ellipse at top left, #242d48, transparent 55%), var(--well); font-size: 14px; line-height: 1.5; }
.tablet-page > * { max-width: 1390px; margin-left: auto; margin-right: auto; padding-left: clamp(14px, 3cqw, 48px); padding-right: clamp(14px, 3cqw, 48px); }
.tablet-page > header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 24px; }
.tablet-page h1, .tablet-page h2, .tablet-page ol { margin: 0; }
.tablet-page h1 { font-size: 26px; }
.tablet-page h2 { font-size: 16px; margin-bottom: 8px; }
.back { cursor: pointer; background: none; border: 1px solid #3a4560; color: inherit; border-radius: 8px; padding: 6px 12px; }
.note, .sources { margin: 16px 0 0; color: #aab4cc; font-size: 13px; line-height: 1.5; }
.prices { margin-top: 24px; }
.prices ul { list-style: none; margin: 8px 0 0; padding: 0; max-width: 520px; }
.prices li { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #2a3450; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; margin-top: 24px; padding-bottom: 40px; }
.columns ol { padding-left: 22px; }
.columns li { margin-bottom: 10px; }
.roll { margin-left: 6px; color: #8ab4f8; font-weight: 600; }
.why { display: block; color: #c8d0e4; font-size: 13px; }
.sources { padding-bottom: 40px; }
a { color: #8ab4f8; }
</style>
