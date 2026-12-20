<template>
  <section>
    <div class="board" role="img" :aria-label="phase.text">
      <div v-for="(cell, i) in cells" :key="i" :class="{ path: cell === '+', blank: i < 9 || i >= 90, room: icons.has(cell) }">
        <img v-if="icons.has(cell)" :src="base + icons.get(cell) + '.webp'" alt="" draggable="false">
        <span v-else-if="cell === 'E'">↑</span>
      </div>
    </div>
    <div>
      <small>СХЕМА · ПРИМЕР РАСКЛАДКИ 9 × 9</small>
      <h2>{{ phase.title }}</h2>
      <div class="switches"><button v-for="(item, i) in phases" :key="item.title" :aria-pressed="i === index" @click="index = i">{{ i + 1 }}. {{ item.tab }}</button></div>
      <p aria-live="polite">{{ phase.text }}</p>
      <div class="legend">
        <span v-for="key in new Set(cells.filter(cell => icons.has(cell)))" :key="key"><img :src="base + icons.get(key) + '.webp'" alt="">{{ names.get(key) }}</span>
      </div>
      <span v-if="plan === 'snake' && index === 2" class="protect"><img :src="base + 'lock.webp'" alt="">Juatalotli · защита на один цикл</span>
      <p class="hint">↑ Вход снизу · золотые клетки обозначают проходы. Сверяй выходы и подсветку на своей консоли.</p>
    </div>
  </section>
  <div v-if="plan === 'rush'" class="fight">
    <figure><img :src="base + 'cinematic.webp'" alt="Атзири"><figcaption>01 · Королева<br>Два красных круга — выйди за оба. На 10% следуй в зеркало.</figcaption></figure>
    <figure><img :src="base + 'serpent.webp'" alt="Форма змеи"><figcaption>02 · Змея<br>Молнии — в свободную полосу. Огненное кольцо — внутрь.</figcaption></figure>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ plan: string }>();
const base = import.meta.env.BASE_URL + 'farm-guides/';
const index = ref(0);
const icons = new Map(Object.entries({ A: 'architect', Q: 'queen', K: 'access', G: 'guard', S: 'spy', F: 'smithy', W: 'armoury', M: 'golem', P: 'power' }));
const names = new Map(Object.entries({ A: 'Архитектор', Q: 'Атзири', K: 'Королевский доступ', G: 'Гарнизон / казармы', S: 'Шпион', W: 'Оружейная', F: 'Кузница', M: 'Мастерская големов', P: 'Генератор' }));
const rush = [
  { tab: 'Маска', title: 'Дойди до Архитектора', text: 'В этом примере маска слева. Поднимись от входа на четыре клетки и на развилке сверни влево. К верхней двери пока не иди.', rows: ['..A++....', '....+....', '....+....', '....+....'] },
  { tab: 'Ключ', title: 'Поставь комнату доступа', text: 'После победы выбери подсвеченную позицию для ключа. Здесь она справа. Маска переедет после закрытия, а часть дороги придётся восстановить.', rows: ['....++K..', '....+....', '....+....', '....+....', '....+....', '....+....'] },
  { tab: 'Дверь', title: 'Ключ раньше двери', text: 'Сначала заверши боковую комнату с ключом. Вернись на развилку и пройди три клетки вверх к короне. Прямая дорожка без ключа дверь не откроет.', rows: ['....+....', '....+....', '....+....', '....++K..', '....+....', '....+....', '....+....', '....+....', '....+....'] },
];
const snake = [
  { tab: 'Начало', title: 'Сначала гарнизон', text: 'Поставь гарнизон над входом, шпиона слева от него. Вместе они превращают гарнизон в казармы легиона II.', rows: ['...SG....'] },
  { tab: 'Поворот', title: 'Оставь место для разворота', text: 'Дострой влево ещё гарнизон и шпиона. Над последним шпионом поставь гарнизон, над ним — шпиона. Между рядами останется зазор.', rows: ['.S.......', '.G.......', '.SGSG....'] },
  { tab: 'Хвост', title: 'Продолжай вправо', text: 'Добавляй пары справа от верхнего шпиона, пока консоль разрешает связь. Не заполняй зазор проходами. Защити крайний правый конец перед запуском.', rows: ['.SGSGSGS.', '.G.......', '.SGSG....'] },
];
const rooms = [
  { tab: 'Основа', title: 'Связь с гарнизоном', text: 'От входа поставь гарнизон, затем оружейную над ним. Проверь подсветку повышения тира.', rows: ['....W....', '....G....'] },
  { tab: 'Кузница', title: 'Усиль оружейную', text: 'Поставь кузницу справа от оружейной. Слева оставь свободное место под алхимическую лабораторию.', rows: ['....WF...', '....G....'] },
  { tab: 'Питание', title: 'Подключи мастерскую', text: 'Справа от кузницы поставь мастерскую големов, над ней генератор. Проверь питание и тир мастерской в подсказке.', rows: ['......P..', '....WFM..', '....G....'] },
];
const phases = computed(() => props.plan === 'rush' ? rush : props.plan === 'snake' ? snake : rooms);
const phase = computed(() => phases.value[index.value]);
const cells = computed(() => [...'....Q....' + phase.value.rows.join('').padStart(81, '.') + '....E....']);
</script>
<style scoped>
section,.fight { display:grid; grid-template-columns:minmax(220px,32%) 1fr; gap:22px; align-items:center; padding:18px; background:#191d29; border:1px solid #594334; border-radius:14px }
.board { display:grid; grid-template-columns:repeat(9,1fr); gap:3px; width:100%; max-width:300px; margin:auto }
.board div { display:grid; place-items:center; aspect-ratio:1; background:#292c37; border-radius:4px; color:#ffc06d; font-weight:bold }
.board .blank { background:transparent }
.board .path { background:#c88943; box-shadow:inset 0 0 0 3px #855429 }
.board .room { background:#563724; outline:1px solid #efb96b }
img { width:100%; height:100%; object-fit:contain }
.switches,.legend,.legend span { display:flex; align-items:center; flex-wrap:wrap; gap:6px }
.legend { gap:14px; font-size:12px }
.protect { display:flex; gap:8px; align-items:center; margin-top:10px; color:#ffd296 }
.protect img,.legend img { width:28px; height:28px }
button { background:#343948; font:inherit; color:#fff; border:0; padding:7px 10px; border-radius:7px; cursor:pointer }
button[aria-pressed=true] { background:#ffca87; color:#261801 }
small { color:#ffc07d; letter-spacing:1px }
.hint { color:var(--muted); font-size:12px }
.fight { grid-template-columns:1fr 1fr; padding:0; border:0; background:none; gap:12px }
figure { display:flex; align-items:center; gap:14px; margin:0; background:var(--panel); border-radius:12px; overflow:hidden; padding-right:10px }
figure img { width:32%; height:120px; object-fit:cover }
@container (max-width:680px) { section,.fight { grid-template-columns:1fr } }
</style>
