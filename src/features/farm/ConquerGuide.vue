<template>
  <section class="conquer">
    <h2>Что кинуть в карту</h2>
    <div class="cards">
      <article><img :src="ctx?.spriteFor('Waystones')" alt=""><b>T15+</b><ItemText text="Waystone (Tier 15)" /><span>Для призыва варлорда. Не нужны дорогие свойства.</span></article>
      <article><img :src="spriteFor('Expedition Tablet')" alt=""><b>0–1</b><span>Табличка необязательна. Сначала проверь круг без покупки.</span></article>
      <article><Castle :size="40" /><b>Армия</b><span>Припасы, золото и войска. Проверь порог силы и требования осады на карточке миссии.</span></article>
    </div>

    <h2>Круг</h2>
    <ol class="loop">
      <li><img :src="ctx?.spriteFor('Waystones')" alt=""><b>Припасы</b><span>Карты за припасами до фактической стоимости круга и резерва.</span></li>
      <li><span class="army"><img :src="art('melee')" alt="Пехота"><img :src="art('archer')" alt="Лучники"></span><b>3 призыва</b><ModTerm en="Beckon Warlord" ru="Три успешных призыва на T15+, не гарантированные три боя. Подбирай отряды против врага." /></li>
      <li><Castle :size="40" /><b>3 замка</b><span>Открой три сюжетных замка; затем забери казну и возможные печати.</span></li>
    </ol>
    <p>Если два подходящих боя не дают призыв, остановись. Попытка на обычном T15 без irradiation помогла части игроков, но не всем.</p>
    <small><a href="https://www.reddit.com/r/PathOfExile2/comments/1ysd3h2/cannot_beckon_warlords_anymore_in_t15s_t16s_bug/" target="_blank" rel="noopener">Отчёт игрока о 18 боях без призыва · 26.12.2026</a></small>
    <h2>Проверка окупаемости</h2>
    <p>Сначала один круг для проверки доступа. Затем три полных круга: запиши карты, расход плиток, золото, припасы, потерю войск, продажи и все минуты. Не считай непроданные вещи прибылью.</p>

    <h2>Что падает</h2>
    <div class="cards">
      <article v-for="castle in castles" :key="castle.lord">
        <Castle :size="34" />
        <b lang="en">{{ castle.lord }}</b><small lang="en">{{ castle.name }}</small>
        <span class="loot"><ItemText :text="castle.vial" /><CatalogPrice :divines="ctx?.priceOf(castle.vial)" :rates="ctx?.rates" /></span>
        <span class="loot"><img :src="spriteFor(signet)" alt=""><ModTerm en="Signet" ru="Печать может выпасть с варлорда. Не гарантирована." /></span>
      </article>
    </div>

    <h2>Три печати → <span lang="en">Sevira</span></h2>
    <div class="cards">
      <article v-for="item in sevira" :key="item.name"><img :src="art(item.icon)" alt=""><b lang="en">{{ item.name }}</b><CatalogPrice :divines="ctx?.priceOf(item.name)" :rates="ctx?.rates" /><small>Пример добычи, шанс не подтверждён</small></article>
    </div>

    <p>Сравни цену продажи трёх печатей с текущим входом к Sevira. 1.0.1 изменил здоровье и лут босса. Редкий самоцвет и камень поддержки не гарантированы.</p>
    <small><a href="https://www.reddit.com/r/PathOfExile2/comments/1yvr2hg/i_spent_269_divines_so_you_dont_have_to_30_sevira/" target="_blank" rel="noopener">Журнал 30 убийств · 28.12.2026</a>: 269 DIV вход, оценка добычи без времени и подтверждённых продаж.</small>
    <h2>Хранилища замков</h2>
    <div class="vault">
      <span v-for="name in vault" :key="name" class="loot"><ItemText :text="name" /><CatalogPrice :divines="ctx?.priceOf(name)" :rates="ctx?.rates" /></span>
    </div>
    <small>Источники: <a href="https://poe2db.tw/us/Version_1.0.1" target="_blank" rel="noopener">патч 1.0.1</a> · <a href="https://poe2db.tw/us/news" target="_blank" rel="noopener">Hotfix 8–9</a> · <a href="https://www.reddit.com/r/PathOfExile2/comments/1ypcfht/intro_to_conquerors_of_wraeclast_mechanic/" target="_blank" rel="noopener">замеры силы карты</a>. Полного замера чистой прибыли нет.</small>
  </section>
</template>

<script setup lang="ts">
import { Castle } from 'lucide-vue-next';
import { inject } from 'vue';
import { itemContextKey } from '#shared/peek/item-context.ts';

import CatalogPrice from '#shared/components/CatalogPrice.vue';
import ItemText from '#shared/components/ItemText.vue';
import ModTerm from '#shared/components/ModTerm.vue';

defineProps<{ spriteFor: (name: string) => string | undefined, league?: string }>();
const ctx = inject(itemContextKey, null);
const art = (name: string) => `${import.meta.env.BASE_URL}farm-guides/conquer/${name}.webp`;
const signet = "Sevira's First Signet";
// The vial follows the faction of the castle.
const castles = [
  { lord: 'Eldra', name: 'Rathmire', vial: 'Bloodvial of Eldra' },
  { lord: 'Rithva', name: 'Lazarin', vial: 'Bloodvial of Rithva' },
  { lord: 'Laukoto', name: 'Morukoa', vial: 'Bloodvial of Komaki' },
];
const sevira = [
  { name: "Pale Sovereign's Demand", icon: 'demand' },
  { name: "Belmund's Bane", icon: 'bane' },
  { name: 'Cradle of Blood', icon: 'cradle' },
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
.loop b, article > b { font-size: 16px; color: #ffd190; }
.army { display: flex; gap: 4px; }
.vault { display: flex; flex-wrap: wrap; gap: 10px 20px; }
.loot, .price { display: inline-flex; align-items: center; gap: 6px; }
.loot img { width: 28px; height: 28px; object-fit: contain; }
.orb { width: 18px; height: 18px; }
small { color: var(--muted); }
</style>
