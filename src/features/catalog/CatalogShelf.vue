<template>
  <nav aria-label="Разделы" class="shelf">
    <h2>
      <button type="button" class="brand" :aria-current="group === 'Главная' ? 'page' : undefined" @click="emit('open', 'Главная')"><Gem :size="23" /> Loot Studio</button>
    </h2>
    <p v-if="commit" class="version">
      <a :href="`https://github.com/thisVioletHydra/let_me_in_filter/commit/${commit.hash}`" target="_blank" rel="noopener" title="Последнее обновление сайта">{{ commit.hash }}</a>
      · <time :datetime="commit.date">{{ updatedAt }}</time>
    </p>
    <hr>
    <h3>Главное</h3>
    <button type="button" :aria-pressed="group === 'Сплетни'" @click="emit('open', 'Сплетни')"><Newspaper :size="18" /> Сплетни</button>
    <button :aria-pressed="group === 'Крафт'" @click="emit('open', 'Крафт')"><Hammer :size="18" /> Мастерская</button>
    <button :aria-pressed="group === 'Стратегии фарма'" @click="emit('open', 'Стратегии фарма')"><Flame :size="18" /> Стратегии фарма</button>
    <button type="button" :aria-pressed="group === 'Секреты PoE'" @click="emit('open', 'Секреты PoE')"><KeyRound :size="18" /> Секреты PoE</button>
    <hr>
    <h3 :id="itemsHeadingId">Предметы</h3>
    <div class="catalog-pair" role="group" :aria-labelledby="itemsHeadingId">
      <button type="button" data-tip="Все предметы" :aria-pressed="group === 'Все предметы'" @click="emit('open', 'Все предметы')"><span>Все</span></button>
      <button type="button" class="unique-link" :aria-pressed="group === 'Уникальные'" @click="emit('open', 'Уникальные')"><span>Уникальные</span></button>
    </div>
    <div class="quick">
      <button v-for="entry in shortcuts.filter(entry => entry.name !== 'Все предметы')" :key="entry.name" :data-tip="entry.name" :aria-label="`${entry.name}: ${entry.count}`" :aria-pressed="group === entry.name" @click="emit('open', entry.name)">
        <component :is="entry.icon" :size="15" aria-hidden="true" /><span class="shortcut-name">{{ entry.name }}</span><small v-if="entry.count" aria-hidden="true">{{ entry.count }}</small>
      </button>
    </div>
    <hr>
    <h3>Билды</h3>
    <button type="button" :aria-pressed="group === 'Стоимость билда'" @click="emit('open', 'Стоимость билда')"><Calculator :size="18" /> Стоимость билда</button>
    <hr>
    <h3>Крафт</h3>
    <button :aria-pressed="group === 'Базы под крафт'" @click="emit('open', 'Базы под крафт')"><WandSparkles :size="18" /> Базы под крафт</button>
    <button :aria-pressed="group === 'Смазка амулетов'" @click="emit('open', 'Смазка амулетов')"><Droplets :size="18" /> Смазка амулетов</button>
    <button :aria-pressed="group === 'Алмазные самоцветы'" @click="emit('open', 'Алмазные самоцветы')"><img :src="diamondJewelIcon" alt="" draggable="false"> Алмазные самоцветы</button>
    <button :aria-pressed="group === 'Экипировка'" @click="emit('open', 'Экипировка')"><img v-if="spriteFor('Orb of Chance')" :src="spriteFor('Orb of Chance')" alt="" draggable="false"><Gem v-else :size="18" />Сфера удачи</button>
      <div v-if="group === 'Экипировка' && equipment" class="subgroups">
        <button v-for="label in groups.get(group)?.labels" :key="label" :aria-pressed="category === label" @click="emit('subgroup', label)">{{ label }}</button>
      </div>
    <button :aria-pressed="group === 'Кольцо Кулемака'" @click="emit('open', 'Кольцо Кулемака')"><img :src="ringIcon" alt="" draggable="false">Кольцо Кулемака</button>
    <button :aria-pressed="group === 'Алмаз суверена'" @click="emit('open', 'Алмаз суверена')"><img :src="diamondIcon" alt="" draggable="false">Алмаз суверена</button>
    <button :aria-pressed="group === 'Правила крафта'" @click="emit('open', 'Правила крафта')"><BookText :size="18" /> Правила крафта</button>
    <hr>
    <h3>Фарм и прогресс</h3>
    <button :aria-pressed="group === 'Таблички'" @click="emit('open', 'Таблички')"><Layers :size="18" /> Таблички</button>
    <button :aria-pressed="group === 'Путевые камни'" @click="emit('open', 'Путевые камни')"><MapIcon :size="18" /> Путевые камни</button>
    <button :aria-pressed="group === 'Награды кампании'" @click="emit('open', 'Награды кампании')"><ListChecks :size="18" /> Награды кампании</button>
    <button :aria-pressed="group === 'Получить 100 лвл'" @click="emit('open', 'Получить 100 лвл')"><Trophy :size="18" /> Получить 100 лвл</button>
    <hr>
    <h3>Категории предметов</h3>
    <template v-for="[name, entries] in categories" :key="name">
      <button :aria-pressed="group === name" @click="emit('toggle', name)">
        <img draggable="false" v-if="spriteFor(entries.icon)" :src="spriteFor(entries.icon)" alt=""><Gem v-else :size="18" />
        {{ name }}<small>{{ entries.count }}</small>
      </button>
      <div v-if="group === name && folded !== name && entries.labels.size > 1" class="subgroups">
        <button v-for="label in entries.labels" :key="label" :aria-pressed="category === label" @click="emit('subgroup', label)">{{ label }}</button>
      </div>
    </template>
    <hr>
    <h3>Предметы и фильтр</h3>
    <button :aria-pressed="group === 'Камни умений'" @click="emit('open', 'Камни умений')"><Sparkles :size="18" /> Камни умений</button>
    <button :aria-pressed="group === 'Лишние дырки'" @click="emit('open', 'Лишние дырки')"><CircleDot :size="18" /> Лишние дырки</button>
    <button :aria-pressed="group === 'Уровни карт'" @click="emit('open', 'Уровни карт')"><ChartNoAxesColumnIncreasing :size="18" /> Что скрыто на картах</button>
    <hr>
    <h3>Данные</h3>
    <button :aria-pressed="group === 'Метрики'" @click="emit('open', 'Метрики')"><Activity :size="18" /> Метрики</button>
    <button type="button" class="language" @click="switchLanguage">{{ english ? 'Русский' : 'English' }}</button>
  </nav>
</template>

<script setup lang="ts">
import type { Component } from 'vue';

import { Activity, BookText, Calculator, ChartNoAxesColumnIncreasing, CircleDot, Droplets, Flame, Gem, Hammer, KeyRound, Layers, ListChecks, Map as MapIcon, Newspaper, Sparkles, Trophy, WandSparkles } from 'lucide-vue-next';
import { useId } from 'vue';
import { english, switchLanguage } from '#i18n/locale.ts';

import commit from 'virtual:studio-commit';

defineProps<{
  group: string,
  category: string,
  folded: string,
  equipment: boolean,
  groups: Map<string, { count: number, labels: Set<string>, icon: string }>,
  categories: [string, { count: number, labels: Set<string>, icon: string }][],
  shortcuts: { name: string, icon: Component, count: number }[],
  spriteFor: (name: string) => string | undefined,
  ringIcon: string,
  diamondIcon: string,
}>();
const emit = defineEmits<{ editor: [], open: [name: string], toggle: [name: string], subgroup: [label: string] }>();
const itemsHeadingId = useId();
const diamondJewelIcon = import.meta.env.BASE_URL + 'jewels/Diamond.webp';
const updatedAt = commit
  ? new Date(commit.date).toLocaleString(english ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : '';
</script>

<style scoped src="./shelf.css"></style>
