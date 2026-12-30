<template>
  <section class="combos">
    <h2>Что качать ради профита</h2>
    <table>
      <thead><tr><th>Ставь рядом</th><th>Комната</th><th>Что получишь</th><th>Цена</th></tr></thead>
      <tbody>
        <tr v-for="row in rows" :key="row.reward">
          <td>
            <div class="near">
            <span v-for="near in row.near" :key="near.room" class="room"><b v-if="near.count > 1">{{ near.count }}×</b><img v-if="icon(near.room)" :src="icon(near.room)" alt="" draggable="false"><ModTerm :en="near.room" :ru="rooms[near.room]?.ru ?? ''" /></span>
            </div>
          </td>
          <td><span class="room main"><img v-if="icon(row.room)" :src="icon(row.room)" alt="" draggable="false"><ModTerm :en="row.room" :ru="rooms[row.room]?.ru ?? ''" /><b v-if="row.tier">{{ row.tier }}</b></span></td>
          <td><ItemText :text="row.reward" /><ModTerm class="why" en="?" :ru="row.note" /></td>
          <td class="price"><template v-if="row.divines"><CatalogPrice :divines="row.divines" :rates="ctx?.rates" /></template><template v-else>—</template></td>
        </tr>
      </tbody>
    </table>
    <div class="secret">
      <h3>Секрет: новые руки и ноги</h3>
      <div class="path">
        <span class="room"><img :src="icon('Synthflesh Lab')" alt="" draggable="false"><ModTerm en="Synthflesh Lab" ru="Лаборатория синтеплоти" /></span>
        <span aria-hidden="true">+</span>
        <span class="room"><img :src="icon('Generator')" alt="" draggable="false"><ModTerm en="Generator" ru="Генератор" /></span>
        <span aria-hidden="true">→</span>
        <span class="room main"><img :src="icon('Flesh Surgeon')" alt="" draggable="false"><ModTerm en="Flesh Surgeon" ru="Хирург плоти" /><b>III</b></span>
        <span aria-hidden="true">→</span>
        <span class="room limbs"><Hand :size="26" /><ModTerm en="1 конечность" ru="Станок Transcension Device: меняет руку или ногу и даёт ей новое свойство. Всего заменить можно до четырёх." /></span>
      </div>
      <div class="path">
        <span class="room main"><img :src="icon('Flesh Surgeon')" alt="" draggable="false"><ModTerm en="Flesh Surgeon" ru="Хирург плоти" /><b>III</b></span>
        <span aria-hidden="true">+</span>
        <span class="room"><img :src="icon('Level up medallion')" alt="" draggable="false"><ModTerm en="Quipolatl's Medallion" ru="Медальон: поднимает комнату на уровень. То же даёт узел атласа Transcendent Progress." /></span>
        <span aria-hidden="true">→</span>
        <span class="room main"><img :src="icon('Flesh Surgeon')" alt="" draggable="false"><ModTerm en="Flesh Surgeon" ru="Хирург плоти" /><b>IV</b></span>
        <span aria-hidden="true">→</span>
        <span class="room limbs"><Hand :size="26" /><Hand :size="26" /><ModTerm en="2 конечности" ru="Станок Transcension Device: меняет руку или ногу и даёт ей новое свойство. Всего заменить можно до четырёх." /></span>
      </div>
      <p>Деньги не приносит, усиливает персонажа. Умер и воскрес: все замены пропали. <a href="https://poe2temple.blog/blog/poe2-limb-modification-guide/" target="_blank" rel="noopener">Свойства</a></p>
    </div>
    <small>Цена не равна доходу: сколько штук падает за забег, никто не измерил. Комнаты: <a href="https://mobalytics.gg/poe-2/guides/vaal-temple" target="_blank" rel="noopener">Mobalytics</a>, <a href="https://odealo.com/articles/path-of-exile-2-temple-guide" target="_blank" rel="noopener">Odealo</a>, <a href="https://pathofexile2.th.gl/guides/all-atziris-temple-rooms" target="_blank" rel="noopener">TH.GL</a>, <a href="https://poe2db.tw/us/Atziri's_Communion" target="_blank" rel="noopener">PoE2DB</a>.</small>
  </section>
</template>

<script setup lang="ts">
import { Hand } from 'lucide-vue-next';
import { computed, inject } from 'vue';
import combos from './data/temple-combos.json';

import CatalogPrice from '../../shared/components/CatalogPrice.vue';
import { itemContextKey } from '../../shared/peek/item-context.ts';
import ItemText from '../../shared/components/ItemText.vue';
import ModTerm from '../../shared/components/ModTerm.vue';

const ctx = inject(itemContextKey, null);
const rooms: Record<string, { icon: string, ru: string }> = combos.rooms;

function icon(room: string): string | undefined {
  const name = rooms[room]?.icon;

  return name ? `${import.meta.env.BASE_URL}farm-guides/${name}.webp` : undefined;
}

// The dearest reward first, by today's prices.
const rows = computed(() => combos.rows
  .map(row => ({ ...row, divines: ctx?.priceOf(row.reward) }))
  .sort((a, b) => (b.divines ?? 0) - (a.divines ?? 0)));
</script>

<style scoped>
.combos { grid-column: 1 / -1; display: grid; gap: 12px; min-width: 0; }
h2, p { margin: 0; }
table { width: 100%; border-collapse: collapse; background: var(--panel); border-radius: 12px; overflow: hidden; }
th, td { padding: 10px 12px; text-align: left; border-block-end: 1px solid var(--line-hover); font-size: 13px; }
th { font-size: 11px; color: var(--muted); }
.near { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; }
.room { display: inline-flex; align-items: center; gap: 6px; }
.room img { width: 34px; height: 34px; object-fit: contain; }
.main b { color: #ffd190; }
.price { white-space: nowrap; }
.why { margin-inline-start: 8px; color: var(--muted); }
small { color: var(--muted); }
.secret { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; padding: 12px; border: 1px dashed #ffd190; border-radius: 12px; font-size: 13px; }
.secret h3, .secret p { flex-basis: 100%; margin: 0; }
.secret h3 { font-size: 14px; color: #ffd190; }
.secret p { color: var(--muted); }
.path { display: flex; flex-basis: 100%; flex-wrap: wrap; gap: 8px 12px; align-items: center; }
.limbs { color: #ffd190; }
@media (max-width: 700px) {
  thead { display: none; }
  table, tbody, tr, td { display: block; }
  tr { padding: 8px 0; border-block-end: 1px solid var(--line-hover); }
  td { border: 0; padding: 4px 12px; }
  .near { display: flex; }
}
</style>
