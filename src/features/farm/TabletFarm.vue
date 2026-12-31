<template>
  <section class="tablet-farm">
    <h2>Бюджетная серия для табличек</h2>
    <p class="intro">Обычные карты и недорогие универсальные таблички — контрольный вариант перед дорогим фармом одной механики.</p>
    <div class="farm">
      <ol>
        <li><Mountain :size="26" aria-hidden="true" /><p>Начни с 10 сопоставимых карт, где билд уверенно убивает босса. Не повышай тир и редкость, если из-за этого растут смерти и время.</p></li>
        <li><MapIcon :size="26" aria-hidden="true" /><p>Для следующей серии используй недорогие <ItemText text="Irradiated Tablet или Overseer Tablet" />. Сравни фактическую цену применения, добытые таблички и время.</p></li>
        <li><Layers :size="26" aria-hidden="true" /><p>Отдельно учитывай проданные таблички и непроданный запас. Не покупай дорогие свойства и не крафть на весь банк до положительного чистого результата.</p></li>
      </ol>
    </div>
    <div class="proof">
      <ShieldCheck :size="19" aria-hidden="true" />
      <div><b>Наблюдение игрока</b><p>В журнале GeneralMort универсальные настройки дали 2,23 таблички на карту за 69 карт, а три таблички механики — 0,42 за 72 карты. Это разные серии у одного игрока, не гарантия и не замер чистой прибыли.</p>
        <a href="https://www.reddit.com/r/PathOfExile2/comments/1yvyb65/i_tracked_nearly_every_map_i_ran_this_league/" target="_blank" rel="noopener noreferrer">Отчёт и таблицы игрока ↗</a>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Layers, Map as MapIcon, Mountain, ShieldCheck } from 'lucide-vue-next';

import ItemText from '#shared/components/ItemText.vue';
</script>

<style scoped>
h2 { margin:30px 0 10px; font-size:17px; }
p { margin:0; font-size:13px; line-height:1.6; color:var(--muted); overflow-wrap:anywhere; }
.intro { margin-bottom:16px; }
.farm ol { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr)); gap:14px; margin:0; padding:0; list-style:none; }
.farm li { display:grid; align-content:start; gap:12px; padding:18px; border:1px solid var(--line); border-radius:14px; background:var(--panel); }
.farm li svg,.proof>svg { color:var(--accent); flex:none; }
.proof { display:flex; align-items:flex-start; gap:12px; padding:16px; margin-top:14px; border:1px solid var(--line-hover); border-radius:14px; background:var(--panel); }
.proof div { display:grid; gap:7px; min-width:0; }
a { color:var(--accent); font-size:13px; overflow-wrap:anywhere; }
</style>
