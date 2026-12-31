<template>
  <section class="method">
    <div class="intro">
      <ShieldCheck :size="20" aria-hidden="true" />
      <div>
        <h2>Фарм без обещаний</h2>
        <p>Conquerors of Wraeclast · 1.0.1 · 31.12.2026</p>
      </div>
    </div>
    <p>Сравнивай чистую прибыль, а не стоимость лута из ролика. У каждого маршрута есть источники, условия запуска и риски.</p>
    <details>
      <summary>Как проверить стратегию на своём билде</summary>
      <ol>
        <li>Начни с 10–20 одинаковых карт или нескольких недорогих входов к боссу. Не покупай дорогие таблички на весь банк.</li>
        <li>Запиши стоимость входов, количество попыток и смертей, фактические продажи, всё время на закупку, забеги и продажу.</li>
        <li>Посчитай чистый доход: выручка минус все расходы, разделить на полное время в часах. Отдельно убери самый удачный забег.</li>
        <li>Если без джекпота стратегия в минусе или уступает дешёвым картам на твоём билде, не повышай вложения.</li>
      </ol>
      <div class="example">
        <b>Почему мы осторожны с цифрами</b>
        <p>Игрок GeneralMort записал 362 карты. Медиана стоимости добычи выросла с 0,15 DIV на раннем атласе до 1,81 DIV на развитом. Автор измерял время внутри карт, а не закупку и продажи: это не чистая прибыль.</p>
        <a href="https://www.reddit.com/r/PathOfExile2/comments/1yvyb65/i_tracked_nearly_every_map_i_ran_this_league/" target="_blank" rel="noopener noreferrer">Исходный отчёт игрока · 29–30.12.2026 <ExternalLink :size="15" aria-hidden="true" /></a>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
import { ExternalLink, ShieldCheck } from 'lucide-vue-next';
</script>

<style scoped>
.method { display:grid; gap:12px; padding:17px 20px; margin:0 0 24px; border:1px solid var(--line-hover); border-radius:14px; background:var(--panel); min-width:0; }
.intro { display:flex; align-items:center; gap:12px; }
.intro>svg { flex:none; color:var(--accent); }
h2 { font-size:17px; margin:0 0 3px; }
p,li { font-size:13px; line-height:1.6; color:var(--muted); margin:0; overflow-wrap:anywhere; }
summary { cursor:pointer; color:var(--text); font-weight:650; min-height:40px; align-content:center; }
ol { display:grid; gap:10px; padding-inline-start:20px; margin:5px 0 14px; }
.example { display:grid; gap:8px; border-top:1px solid var(--line); padding-top:12px; }
a { display:inline-flex; align-items:center; gap:5px; color:var(--accent); width:fit-content; max-width:100%; overflow-wrap:anywhere; }
a svg { flex:none; }
</style>
