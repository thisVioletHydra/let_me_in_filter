<template>
  <section class="combos">
    <h2>Комнаты и возможные награды</h2>
    <table>
      <thead><tr><th>Условия и связи</th><th>Комната</th><th>Возможная награда</th><th>Цена за шт. (снимок)</th></tr></thead>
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
    <small>Это условия получения возможных наград, не гарантия выпадения. Особые комнаты исчезают после закрытия доступного храма. Генератор запитывает через проходы, одного соседства недостаточно. Цены показаны за единицу из снимка рынка, не за забег. Источники: <a href="https://poe2db.tw/us/Atziris_Temple" target="_blank" rel="noopener">PoE2DB</a>, <a href="https://www.reddit.com/r/PathOfExile2/comments/1ywmfpr/ethical_guide_to_temple_farming_updated_for_10/" target="_blank" rel="noopener">маршрут игрока 1.0</a>, <a href="https://poe2db.tw/us/Atlas_passive_skill" target="_blank" rel="noopener">дерево Атласа</a>.</small>
  </section>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { itemContextKey } from '#shared/peek/item-context.ts';

import combos from './data/temple-combos.json';
import CatalogPrice from '#shared/components/CatalogPrice.vue';
import ItemText from '#shared/components/ItemText.vue';
import ModTerm from '#shared/components/ModTerm.vue';

const ctx = inject(itemContextKey, null);
const rooms: Record<string, { icon: string, ru: string }> = combos.rooms;

function icon(room: string): string | undefined {
  const name = rooms[room]?.icon;

  return name ? `${import.meta.env.BASE_URL}farm-guides/${name}.webp` : undefined;
}

// Order by quoted unit price, not by profitability.
const rows = computed(() => combos.rows
  .map(row => ({ ...row, divines: ctx?.priceOf(row.reward) }))
  .sort((a, b) => (b.divines ?? 0) - (a.divines ?? 0)));
</script>

<style scoped>
.combos { grid-column: 1 / -1; display: grid; gap: 12px; min-width: 0; }
h2 { margin: 0; }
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
@media (max-width: 700px) {
  thead { display: none; }
  table, tbody, tr, td { display: block; }
  tr { padding: 8px 0; border-block-end: 1px solid var(--line-hover); }
  td { border: 0; padding: 4px 12px; }
  .near { display: flex; }
}
</style>
