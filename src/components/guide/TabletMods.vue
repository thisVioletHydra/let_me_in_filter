<template>
  <section class="tablet-mods" aria-labelledby="tablet-mods-title">
    <h2 id="tablet-mods-title">Таблички: какие префиксы и суффиксы богаче</h2>
    <p class="note">{{ data.note }}</p>
    <div class="prices">
      <h3>Цены по типам табличек</h3>
      <p class="note">{{ data.typePricesNote }}</p>
      <ul>
        <li v-for="type in data.typePrices" :key="type.name"><span>{{ type.name }}</span><strong>{{ type.divine }} Div</strong></li>
      </ul>
    </div>
    <div class="columns">
      <div>
        <h3>Префиксы</h3>
        <ol>
          <li v-for="mod in data.prefixes" :key="mod.name"><strong>{{ mod.name }}</strong> <span class="roll">{{ mod.roll }}</span><span class="why">{{ mod.why }}</span></li>
        </ol>
      </div>
      <div>
        <h3>Суффиксы</h3>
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
</script>

<style scoped>
.tablet-mods { margin-top: 48px; }
.tablet-mods h2 { font-size: 22px; }
.note, .sources { color: #aab4cc; font-size: 13px; line-height: 1.5; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; margin-top: 16px; }
.columns h3 { font-size: 16px; margin: 0 0 8px; }
.columns ol { margin: 0; padding-left: 22px; }
.columns li { margin-bottom: 10px; }
.prices { margin-top: 16px; }
.prices h3 { font-size: 16px; margin: 0 0 6px; }
.prices ul { list-style: none; margin: 8px 0 0; padding: 0; max-width: 520px; }
.prices li { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #2a3450; }
.roll { margin-left: 6px; color: #8ab4f8; font-weight: 600; }
.why { display: block; color: #c8d0e4; font-size: 13px; }
a { color: #8ab4f8; }
</style>
