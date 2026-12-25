<template>
  <section class="kulemak">
    <div class="main page-body">
      <header class="page-head"><h1>Кольцо Кулемака</h1><button @click="emit('back')">← Все предметы</button></header>
      <RingImport @import="loadRing" />
      <div class="bar">
        <button v-for="(title, i) in tabs" :key="title" :aria-pressed="tab === i" @click="tab = i">{{ title }}</button>
        <select v-model="profile" aria-label="Тип билда">
          <option :value="-1">Все билды</option>
          <option v-for="(name, i) in profiles" :key="name" :value="i">{{ name }}</option>
        </select>
      </div>
      <template v-if="tab === 0">
        <div class="bar pools">
          <button :aria-pressed="!pool" @click="pool = ''">Все · {{ mods.length }}</button>
          <button v-for="name in liches" :key="name" :data-lich="name" :aria-pressed="pool === name" @click="pool = pool === name ? '' : name">{{ name }} · {{ mods.filter(m => m.lich === name).length }}</button>
          <button class="gold" @click="explosion">✦ Хочу взрывы</button>
        </div>
        <p>Выбери до четырёх эффектов. Балл из 9 показывает полезность для выбранного билда.</p>
        <input v-model="query" type="search" placeholder="Найти эффект · дух, взрыв, скорость, крит…" aria-label="Поиск эффекта">
        <div class="grid">
          <button v-for="mod in visible" :key="mod.id" class="mod" :data-lich="mod.lich" :aria-pressed="chosen.includes(mod)" :disabled="chosen.length === 4 && !chosen.includes(mod)" @click="toggle(mod)">
            <small>{{ mod.lich }} · {{ power(mod) }}/9 <b>{{ chosen.includes(mod) ? '✓' : '+' }}</b></small>
            <strong>{{ mod.label }}</strong>{{ mod.effect }}
          </button>
        </div>
        <p v-if="!visible.length">Нет совпадений. <button @click="pool = ''; query = ''">Сбросить поиск</button></p>
      </template>
      <template v-if="tab === 1">
        <h2>Лучшие сочетания</h2>
        <p v-if="chosen.some(mod => mod.id === 33)" class="gold">Для взрывов бери Каргала трижды. 10% — шанс срабатывания, вероятность получить мод неизвестна.</p>
        <p>Проверено {{ ranking.count.toLocaleString('ru') }} четвёрок без повторов. Это теоретические сочетания, совместимость всех модов в игре не подтверждена.</p>
        <button v-if="chosen.length" :aria-pressed="locked" @click="locked = !locked">Сохранить в подборе выбранные моды · {{ chosen.length }}</button>
        <button v-for="(row, i) in ranking.best" :key="i" class="result" @click="apply(row.items)">
          <b>№{{ i+1 }}</b>
          <span><span v-for="item in row.items" :key="item.id" :data-lich="item.lich">{{ item.label }}</span></span>
          <strong>{{ engine.score(row.items) }} →</strong>
        </button>
        <h2>Как считаем</h2>
        <p>60 баллов за силу, 25 за предполагаемый спрос, до 15 за сочетания. Сила — сумма оценок модов для билда, делённая на 36. В режиме «Все билды» для каждого мода берём лучшую оценку.</p>
        <p>Спрос — средневзвешенная полезность для четырёх типов билдов, тоже от 0 до 1. Оценки 1–9 заданы вручную. Вес отражает твою оценку популярности билда. Реальные сделки и величина роллов не учитываются.</p>
        <label v-for="(name, i) in profiles" :key="name">{{ name }} <input v-model.number="weights[i]" type="range" min="1" max="9"> ×{{ weights[i] }}</label>
        <button @click="weights = [1, 1, 1, 1]">Равный спрос</button>
        <p>Каждая связка даёт +5, максимум три. Например, шанс крита и критический урон. Условные эффекты считаем активными. Проверь требования к характеристикам.</p>
      </template>
      <article v-if="tab === 2">
        <h2>Как получить четыре свойства</h2>
        <p>По данным PoE2 Wiki, особые свойства кольца не делятся на префиксы и суффиксы. Свободный префикс для взрывов не требуется. Пятое свойство получить нельзя, а после выпадения выбор личей уже завершён.</p>
        <p>В бою с Сосудом Кулемака после победы выбирай Steal a Lich’s Power и одну из трёх статуй. Это добавляет скрытое свойство из пула лича и усиливает босса. Повтори до трёх раз. Можно выбирать одного лича несколько раз.</p>
        <div class="grid">
          <button v-for="(name, i) in liches" :key="name" class="mod" :data-lich="name" @click="pool = name; query = ''; tab = 0">
            <small>{{ name }} · {{ ['Amanamu', 'Kurgal', 'Ulaman'][i] }} ↗</small>
            {{ ['Броня, огонь, сила и эффективность удержания духа.', 'Взрывы, энергетический щит, мана, холод и чары.', 'Жизнь, скорость атак, молния, снаряды и уклонение.'][i] }}
          </button>
        </div>
        <p>Take the Finger завершает бой с текущим числом модов. После трёх усилений выбери Return the Finger и победи босса на полной мощности. Четвёртый мод случайный из трёх пулов. Свойства раскроются при выпадении кольца.</p>
        <h2>Как охотиться за взрывами</h2>
        <p class="gold">Каргал → Каргал → Каргал → Return the Finger</p>
        <p>Так ты трижды выбираешь нужный пул. Шанс получить конкретное свойство неизвестен. Четвёртая попытка случайна, а бой станет сложнее.</p>
        <p>Кольцо накладывает Истощение Бездны при попадании. С модом взрыва поражённая цель при смерти имеет 10% шанс взорваться и нанести физический урон в размере 10% её здоровья. Это шанс срабатывания, а не выпадения.</p>
        <button @click="explosion">Собрать кольцо со взрывами →</button>
        <p>Группировка по <a href="https://www.poe2wiki.net/wiki/Grip_of_Kulemak" target="_blank" rel="noopener">PoE2 Wiki ↗</a>. Значения по <a href="https://poe2db.tw/ru/Grip_of_Kulemak" target="_blank" rel="noopener">PoE2DB ↗</a>. В справочниках есть расхождения. <a href="https://www.poe2wiki.net/wiki/Vessel_of_Kulemak" target="_blank" rel="noopener">Механика боя ↗</a></p>
      </article>
    </div>
    <aside>
      <header><small>Моё кольцо · {{ chosen.length }}/4</small><button :disabled="!chosen.length" @click="clearRolls(); chosen = []">Очистить</button></header>
      <img :src="icon" data-peek="Grip of Kulemak" data-peek-unique alt="" draggable="false">
      <h2>Grip of Kulemak</h2>
      <p>Хватка Кулемака · Abyssal Signet</p>
      <p>Накладывает Истощение Бездны при попадании. Площадь присутствия и радиус света снижены на 20–30%.</p>
      <div v-for="(mod, i) in chosen" :key="mod.id" :data-lich="mod.lich" class="slot">
        <button :aria-label="'Убрать ' + mod.label" @click="toggle(mod)">×</button>
        <strong>{{ mod.label }} · {{ mod.lich }}</strong>{{ mod.effect }}
        <small v-for="line in imported?.get(mod.id)" :key="line" class="rolled">{{ line }}</small>
        <button v-if="chosen.length === 4 && i !== 3" @click="toggleLast(mod)">Поставить четвёртым</button>
      </div>
      <button v-for="n in 4 - chosen.length" :key="n" class="empty" @click="tab = 0; query = ''; pool = ''">+ Свойство {{ chosen.length + n }}</button>
      <header><h2>Оценка модели</h2><b>{{ engine.score(chosen) }} / 100</b></header>
      <RingPrice v-if="chosen.length" :key="chosen.map(m => m.id).join('-')" :items="chosen" :rates="rates" :partial="partial" />
      <p v-for="pair in pairs" :key="pair">{{ pair }}</p>
      <p v-if="chosen.length">Для всей комбинации · {{ chosen.slice(0, 3).map(m => m.lich).join(' → ') }}{{ chosen.length === 4 ? ' → случайный пул' : '' }}</p>
      <p v-if="chosen.length">Чтобы чаще пробовать один эффект, повторяй его лича. Конкретный мод выбрать нельзя.</p>
      <button class="primary" @click="locked = chosen.length > 0 && chosen.length < 4; tab = 1">{{ chosen.length && chosen.length < 4 ? 'Подобрать дополнения' : 'Посмотреть топ-5' }}</button>
      <button v-if="chosen.length" class="copy" @click="copy">{{ copyText }}</button>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { Mod } from '../../studio/rings/kulemak.ts';

import { computed, ref, shallowRef, watch } from 'vue';
import { affinity, liches, model, mods, profiles } from '../../studio/rings/kulemak.ts';

import RingImport from './RingImport.vue';
import RingPrice from './RingPrice.vue';

defineProps<{ icon: string, rates: ExchangeRates | undefined }>();
const imported = shallowRef<Map<number, string[]>>();
const partial = ref(false);

function loadRing(items: Mod[], rolls: Map<number, string[]>, incomplete: boolean) {
  apply(items);
  imported.value = rolls;
  partial.value = incomplete;
  pool.value = '';
  query.value = '';
}
const emit = defineEmits<{ back: [] }>();
const tabs = ['Конструктор', 'Топ сочетаний', 'Бой и личи'];
const tab = ref(0);
const pool = ref('');
const profile = ref(-1);
const query = ref('');
const locked = ref(false);
const weights = ref([1, 1, 1, 1]);
const chosen = shallowRef<Mod[]>([]);
const engine = computed(() => model(profile.value, weights.value));
const ranking = computed(() => engine.value.rank(locked.value ? chosen.value : []));
const visible = computed(() => mods.filter(mod => (!pool.value || mod.lich === pool.value)
  && [mod.label, mod.effect, mod.lich].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))
  .sort((a, b) => power(b) - power(a)));
const pairs = computed(() => chosen.value.flatMap((a, item) => chosen.value.slice(item + 1)
  .filter(b => affinity(a, b))
  .map(b => a.label + ' + ' + b.label)).slice(0, 3));
const copyText = ref('Скопировать кольцо');

watch(chosen, () => {
  copyText.value = 'Скопировать кольцо';
  try {
    localStorage.setItem('loot.kulemak.v1', JSON.stringify({ ids: chosen.value.map(m => m.id), rolls: [...(imported.value ?? [])], partial: partial.value }));
  } catch {
  }
});

try {
  const saved = JSON.parse(localStorage.getItem('loot.kulemak.v1') ?? '[]');
  const ids: unknown = Array.isArray(saved) ? saved : saved.ids;
  if (Array.isArray(ids))
    chosen.value = [...new Set(ids)].flatMap(id => mods.filter(mod => mod.id === id)).slice(0, 4);
  partial.value = saved.partial === true;
  if (Array.isArray(saved.rolls) && saved.rolls.every((pair: unknown) => Array.isArray(pair)
    && Array.isArray(pair[1]) && pair[1].every((line: unknown) => typeof line === 'string')))
    imported.value = new Map(saved.rolls);
} catch {
}

function power(mod: Mod) {
  return profile.value < 0 ? Math.max(...mod.utility) : mod.utility[profile.value];
}

function toggle(mod: Mod) {
  clearRolls();

  if (chosen.value.includes(mod))
    chosen.value = chosen.value.filter(item => item !== mod);
  else if (chosen.value.length < 4)
    chosen.value = [...chosen.value, mod];
}

function toggleLast(mod: Mod) {
  chosen.value = [...chosen.value.filter(item => item !== mod), mod];
}

function clearRolls() {
  imported.value = undefined;
  partial.value = false;
}

function apply(items: Mod[]) {
  clearRolls();
  chosen.value = items;
  locked.value = false;
  tab.value = 0;
}

function explosion() {
  const mod = mods.find(item => item.id === 33);
  if (mod === null || mod === undefined)
    return;

  if (chosen.value.length === 4 && !chosen.value.includes(mod) && !window.confirm('Заменить четвёртое свойство на взрывы?'))
    return;

  clearRolls();
  chosen.value = [mod, ...chosen.value.filter(item => item !== mod)].slice(0, 4);
  profile.value = 0;
  locked.value = true;
  tab.value = 1;
}

async function copy() {
  try {
    await navigator.clipboard.writeText(['Grip of Kulemak · Abyssal Signet', ...chosen.value.map(m => m.lich + ' · ' + m.effect)].join('\n'));
    copyText.value = 'Скопировано';
  } catch {
    copyText.value = 'Копирование недоступно';
  }
}
</script>

<style scoped src="../../styles/kulemak.css"></style>
