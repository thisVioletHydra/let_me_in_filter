<template>
  <section class="plans">
    <div class="key">
      <strong>Пример расстановки</strong>
      <span>Вход ↗ · золотые клетки — проходы · светлая рамка — новые клетки</span>
    </div>
    <div class="stages">
      <figure v-for="(phase,i) in phases" :key="phase.title">
        <h3><b>0{{ i + 1 }}</b>{{ phase.title }}</h3>
        <div class="map" aria-hidden="true">
          <div class="board">
            <div v-for="(cell,j) in phase.cells" :key="j" :class="{ path: cell === '+', room: icons.has(cell), fresh: cell !== '.' && i > 0 && phases[i-1].cells[j] !== cell }">
              <img v-if="icons.has(cell)" :src="base + icons.get(cell) + '.webp'" alt="" draggable="false">
            </div>
            <img v-if="plan === 'rush'" class="queen" :src="base + 'queen.webp'" alt="">
            <span class="entry">Вход ↗</span>
          </div>
        </div>
        <figcaption>{{ phase.text }}</figcaption>
      </figure>
    </div>
    <div class="legend">
      <span v-for="key in legend" :key="key"><img :src="base + icons.get(key) + '.webp'" alt="">{{ names.get(key) }}</span>
    </div>
    <small>Позиции могут отличаться. Перед установкой проверь выходы и подсветку связей на консоли.</small>
    <div v-if="plan === 'hydra'" class="medals">
      <div v-for="medal in medals" :key="medal.id">
        <img :src="base + medal.id + '.webp'" alt="" draggable="false">
        <span><strong>{{ medal.name }}</strong>{{ medal.action }}</span>
      </div>
    </div>
  </section>
  <div v-if="plan === 'rush'" class="fight">
    <figure><img :src="base + 'cinematic.webp'" alt="Атзири"><figcaption>01 · Королева<br>Два красных круга — выйди за оба. На 10% следуй в зеркало.</figcaption></figure>
    <figure><img :src="base + 'serpent.webp'" alt="Форма змеи"><figcaption>02 · Змея<br>Молнии — в свободную полосу. Огненное кольцо — внутрь.</figcaption></figure>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { plans } from '../../studio/temple-plans.ts';

const props = defineProps<{ plan: string }>();
const base = import.meta.env.BASE_URL + 'farm-guides/';
const icons = new Map(Object.entries({ H: 'alchemy_lab_temp', X: 'corruption_chamber', R: 'sacrificial_chamber', T: 'thaumaturge', V: 'vault', A: 'architect', Q: 'queen', K: 'access', G: 'guard', S: 'spy', F: 'smithy', W: 'armoury', M: 'golem', P: 'power' }));
const names = new Map(Object.entries({ H: 'Алхимическая лаборатория', X: 'Зал осквернения', R: 'Жертвенная палата', T: 'Тауматург', V: 'Хранилище валюты', A: 'Архитектор', Q: 'Атзири', K: 'Королевский доступ', G: 'Гарнизон / казармы', S: 'Шпион', W: 'Оружейная', F: 'Кузница', M: 'Мастерская големов', P: 'Генератор' }));
const medals = [
  { id: 'lock', name: 'Juatalotli', action: 'Защити комнату от следующей дестабилизации.' },
  { id: 'add', name: 'Uromoti', action: 'Добавь комнату, указанную на медальоне.' },
  { id: 'raise', name: 'Quipolatl', action: 'Подними тир на один. Повторный бонус не складывается.' },
  { id: 'reroll', name: 'Puhuarte', action: 'Поставь полезные карты, затем замени остаток.' },
];

const phases = computed(() => (plans.get(props.plan) ?? []).map(phase => ({
  ...phase,
  cells: [...phase.rows.join('').padStart(81, '.')],
})));
const legend = computed(() => new Set([...(props.plan === 'rush' ? ['Q'] : []), ...phases.value.flatMap(phase => phase.cells).filter(cell => icons.has(cell))]));
</script>
<style scoped>
.plans { display:grid; gap:12px }
.key,.legend,.legend span,h3 { display:flex; align-items:center; gap:10px; flex-wrap:wrap }
.key span,small { color:var(--muted); font-size:12px }
.stages,.fight { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px }
figure { margin:0; background:var(--panel); border-radius:12px; overflow:hidden; border:1px solid #38445a }
h3 { margin:14px 14px 0; font-size:15px }
b,.entry { color:#ffd190 }
.map { display:grid; place-items:center; aspect-ratio:1.1; max-width:410px; margin:auto; background:radial-gradient(#363341,transparent 69%) }
.board { position:relative; width:65%; aspect-ratio:1; display:grid; grid-template:repeat(9,1fr)/repeat(9,1fr); gap:1%; transform:scaleY(.82) rotate(45deg) }
.board div { position:relative; border:1px solid #384154; border-radius:12%; background:#161d2b }
.board .room { background:#255555; border-color:#67b6aa }
.board .path { background:#916537; border-color:#dda660 }
.board .fresh { outline:2px solid #ffe2aa; box-shadow:0 0 9px #ffba5777 }
.board img,.entry { position:absolute; transform:rotate(-45deg) scaleY(1.22) }
img { object-fit:contain; width:100%; height:100% }
.board .queen { width:11%; height:11%; top:-13%; left:44.5% }
.entry { top:105%; width:32%; left:34%; text-align:center; font-weight:bold; font-size:12px; white-space:nowrap }
figcaption { padding:12px 16px 16px; font-size:13px }
.legend { gap:16px; font-size:13px }
.legend img { width:30px; height:30px }
.fight { grid-template-columns:1fr 1fr }
.fight figure { display:flex; align-items:center }
.fight img { width:32%; height:120px; object-fit:cover }
@container (max-width:800px) { .stages,.fight { grid-template-columns:1fr } }
.medals { grid-column:1/-1; display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:10px }
.medals div { display:flex; gap:10px; align-items:center; padding:10px; border-radius:9px; font-size:12px; background:#ffffff08 }
.medals img { width:36px; height:36px }
.medals strong { display:block; color:#ffca87 }
</style>
