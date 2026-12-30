<template>
  <section class="conquer">
    <h2>Что кинуть в карту</h2>
    <div class="cards">
      <article><img :src="ctx?.spriteFor('Waystones')" alt=""><b>6 свойств</b><ItemText text="Waystone (Tier 15)" /><ModTerm en="Corrupted" ru="Осквернённый" /></article>
      <article><img :src="spriteFor('Expedition Tablet')" alt=""><b>1 ×</b><ItemText text="Expedition Tablet" /><ModTerm en="35% increased Gold found" ru="На 35% больше золота" /></article>
      <article><img :src="spriteFor('Irradiated Tablet')" alt=""><b>2 ×</b><span>любые таблички</span><ModTerm en="35% increased Gold found" ru="На 35% больше золота" /></article>
    </div>
    <TradeButtons :buy="buy" :league="league" />

    <h2>Круг</h2>
    <ol class="loop">
      <li><b>2</b><img :src="ctx?.spriteFor('Waystones')" alt=""><span>карты за припасами</span></li>
      <li><b>3</b><span class="army"><img :src="art('melee')" alt="Пехота"><img :src="art('archer')" alt="Лучники"></span><ModTerm en="Beckon Warlord" ru="Призвать варлорда в конце каждой битвы. Пехота спереди, лучники сзади." /></li>
      <li><b>3</b><Castle :size="40" /><span>замка в том же порядке</span></li>
    </ol>

    <h2>Ещё способы</h2>
    <div class="cards ways">
      <article v-for="way in ways" :key="way.video">
        <b>{{ way.income }}</b>
        <strong>{{ way.title }}</strong>
        <span><ItemText :text="way.how" /></span>
        <a :href="'https://www.youtube.com/watch?v=' + way.video" target="_blank" rel="noopener">{{ way.author }}, {{ way.date }} ↗</a>
      </article>
    </div>

    <h2>Что падает</h2>
    <div class="cards">
      <article v-for="castle in castles" :key="castle.lord">
        <Castle :size="34" />
        <b lang="en">{{ castle.lord }}</b><small lang="en">{{ castle.name }}</small>
        <span class="loot"><ItemText :text="castle.vial" /><CatalogPrice :divines="ctx?.priceOf(castle.vial)" :rates="ctx?.rates" /></span>
        <span class="loot"><img :src="spriteFor(signet)" alt=""><ModTerm en="Signet" ru="Одна из трёх печатей Sevira. Какая из какого замка, источники не пишут." /></span>
      </article>
    </div>

    <h2>Три печати → <span lang="en">Sevira</span></h2>
    <div class="cards">
      <article v-for="item in sevira" :key="item.name"><img :src="art(item.icon)" alt=""><b lang="en">{{ item.name }}</b><span>{{ item.chance }}</span><span class="price">≈ {{ item.divines }} <img class="orb" :src="spriteFor('Divine Orb')" alt="Divine"></span></article>
    </div>

    <h2>Хранилища замков</h2>
    <div class="vault">
      <span v-for="name in vault" :key="name" class="loot"><ItemText :text="name" /><CatalogPrice :divines="ctx?.priceOf(name)" :rates="ctx?.rates" /></span>
    </div>
    <small>Круг и таблички: <a href="https://poexile.com/news/2026-12-16-kowa-conquerors-farm/" target="_blank" rel="noopener">Kowa</a> (цифры до патча 1.0.0c). Шансы и цены Sevira: <a href="https://xboosty.com/blog/path-of-exile-2/poe-2-conquerors-of-wraeclast-rewards-what-to-farm-and-how-135" target="_blank" rel="noopener">xboosty</a>, 24.12. <a href="https://www.youtube.com/watch?v=sYDEcDuOl4A" target="_blank" rel="noopener">Видео</a> · <a href="https://www.poe2way.com/patch-notes/1.0.1/en" target="_blank" rel="noopener">Патч 1.0.1</a></small>
  </section>
</template>

<script setup lang="ts">
import type { Purchase } from './purchase-link.ts';

import { Castle } from 'lucide-vue-next';
import { inject } from 'vue';

import CatalogPrice from '../../shared/components/CatalogPrice.vue';
import { itemContextKey } from '../../shared/peek/item-context.ts';
import ItemText from '../../shared/components/ItemText.vue';
import ModTerm from '../../shared/components/ModTerm.vue';
import TradeButtons from './TradeButtons.vue';

defineProps<{ spriteFor: (name: string) => string | undefined, league?: string }>();
const ctx = inject(itemContextKey, null);
const art = (name: string) => `${import.meta.env.BASE_URL}farm-guides/conquer/${name}.webp`;
const signet = "Sevira's First Signet";
const gold = [1276056105];
const buy: Purchase[] = [
  { label: 'Expedition Tablet с золотом', type: 'Expedition Tablet', price: 'цену смотри на трейде', stats: gold },
  { label: 'Irradiated Tablet с золотом', type: 'Irradiated Tablet', price: 'вместо любой из двух других', stats: gold },
];
// The vial follows the faction of the castle.
const castles = [
  { lord: 'Eldra', name: 'Rathmire', vial: 'Bloodvial of Eldra' },
  { lord: 'Rithva', name: 'Lazarin', vial: 'Bloodvial of Rithva' },
  { lord: 'Laukoto', name: 'Morukoa', vial: 'Bloodvial of Komaki' },
];
const sevira = [
  { name: "Pale Sovereign's Demand", icon: 'demand', chance: '≈ 13%', divines: 17 },
  { name: "Belmund's Bane", icon: 'bane', chance: '≈ 4%', divines: 5 },
  { name: 'Cradle of Blood', icon: 'cradle', chance: '≈ 15%', divines: 2 },
];
// One author each, taken from auto-captions of the videos.
const ways = [
  { income: '34 Divine за час', title: 'Три замка с малой армией', how: 'Армия чуть выше порога, врагов убиваешь сам. 3 × Irradiated Tablet на редкость, золото и Waystone. Два замка требуют T15, остальное T1. Это один забег.', video: 'wMeCSL5KFAg', author: 'Explosive Paddle', date: '23.12' },
  { income: '34 Divine в час', title: 'Один варлорд по кругу', how: 'Заранее накопи около 100 000 припасов. Армию держи чуть выше порога, бей того варлорда, чья печать и флакон крови дороже. 136 Divine за 4 часа и 24 убийства; припасы в расход, похоже, не входят.', video: 'auWZKPIM_PQ', author: 'Fridgely', date: '25.12' },
  { income: '≈ 280 Divine с 5 замков', title: 'Быстрые замки ради печатей', how: 'Варлорд почти всегда роняет печать по 2–3 Divine. Замок возвращает Beckon Warlord: на огненном узле мечей всегда, на обычном примерно в половине случаев. С патча 1.0.1 позвать варлорда можно только на T15+. Время не замерено.', video: 'nOypYQp6ZI8', author: 'BawLoch', date: '22.12' },
  { income: '1 Divine за 3–4 карты', title: 'Только командиры', how: 'Все войска отдаёшь пленным командирам, по табличке на карту. Пехота в верхний слот, стрелки в нижний. Карта идёт около 40 минут.', video: 'gt8TXGI9-PI', author: 'Spud the King', date: '24.12' },
];
const vault = ['Divine Orb', 'Sovereign Iron', 'Undying Hide', 'Eternal Gold'];
</script>

<style scoped>
.conquer { display: grid; gap: 14px; }
h2 { margin: 12px 0 0; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
article, .loop li { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 14px 10px; border-radius: 12px; background: var(--panel); text-align: center; font-size: 13px; }
article > img { width: 64px; height: 64px; object-fit: contain; }
.loop { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; padding: 0; margin: 0; list-style: none; }
.loop img { height: 44px; object-fit: contain; }
.ways a { margin-top: auto; }
.loop b, article > b { font-size: 16px; color: #ffd190; }
.army { display: flex; gap: 4px; }
.vault { display: flex; flex-wrap: wrap; gap: 10px 20px; }
.loot, .price { display: inline-flex; align-items: center; gap: 6px; }
.loot img { width: 28px; height: 28px; object-fit: contain; }
.orb { width: 18px; height: 18px; }
small { color: var(--muted); }
</style>
