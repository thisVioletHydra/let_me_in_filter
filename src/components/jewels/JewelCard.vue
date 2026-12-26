<template>
  <article :class="card.kind">
    <header>
      <span class="stone"><img :src="art" alt="" draggable="false"></span>
      <span class="verdict">{{ verdict }}</span>
    </header>
    <ul>
      <li v-for="mod in mods" :key="mod.text" :title="mod.ru" :class="[mod.mark, { plain: !mod.value }]">
        <p><b v-if="mod.value">{{ mod.value }}</b> <span>{{ mod.label }}</span><em v-if="mod.mark === 'swap'">лишнее</em></p>
        <i v-if="mod.max" class="range" aria-hidden="true" :style="{ '--from': mod.min / mod.max }"></i>
      </li>
    </ul>
    <p class="why"><strong v-if="card.title !== verdict">{{ card.title }}</strong>{{ card.why }}</p>
  </article>
</template>

<script setup lang="ts">
import type { Sieve } from '../../studio/crafting/sieves.ts';

import { computed } from 'vue';

const props = defineProps<{
  card: Sieve['cards'][number]
  art: string
}>();
const verdicts = { keep: 'Берём', sell: 'Оценить', trash: 'Мусорка' };
const verdict = computed(() => verdicts[props.card.kind]);
// Диапазон «(8–12)%» или число в начале строки выносится крупно, остальное идёт подписью.
const rollPattern = /\((\d+)–(\d+)\)%?|^\+\d+%|^\d+%/u;
const mods = computed(() => props.card.mods.map(([en, ru, mark]) => {
  const text = en;
  const found = rollPattern.exec(text);
  if (found === null)
    return { text, ru, mark, value: '', label: text, min: 0, max: 0 };

  const [whole, min, max] = found;

  return {
    text,
    ru,
    mark,
    value: whole.replace(/[()]/gu, ''),
    label: text.replace(whole, '').replace(/^\+(?=\s)/u, '').replace(/\s+/gu, ' ').trim(),
    min: Number(min ?? 0),
    max: Number(max ?? 0),
  };
}));
</script>

<style scoped>
article { display:flex; flex-direction:column; min-width:0; padding:18px; background:var(--card); border:1px solid var(--stroke); border-radius:20px }
header { display:flex; align-items:center; justify-content:space-between; gap:8px }
.stone { display:grid; place-items:center; width:48px; height:48px; border-radius:50%; background:color-mix(in srgb, var(--gem) 14%, transparent) }
.stone img { width:40px; height:40px; object-fit:contain }
.verdict { padding:3px 11px; border:1px solid var(--stroke); border-radius:20px; font-size:12px; color:var(--text); white-space:nowrap }
.verdict::before { content:''; display:inline-block; width:7px; height:7px; margin-right:7px; border-radius:50%; background:#63c9a0 }
.sell .verdict::before { background:#d5ad62 }
.trash .verdict::before { background:#d9737d }
ul { list-style:none; margin:10px 0 0; padding:0 }
.plain p span { font-size:15px; color:var(--text) }
.bad.plain p span,.swap.plain p span { color:var(--quiet) }
.why strong { display:block; font-weight:600; color:var(--text) }
li { padding:10px 0 }
li p { margin:0; line-height:1.3 }
b { display:block; font-size:23px; font-weight:500; letter-spacing:-.02em; color:var(--text) }
p span { font-size:12.5px; color:var(--quiet) }
.range { display:block; height:5px; margin-top:7px; border-radius:3px; background:linear-gradient(90deg, #33415a calc(var(--from) * 100%), transparent 0), repeating-linear-gradient(115deg, #5b6983 0 2px, transparent 2px 4px) }
.good .range { background:linear-gradient(90deg, var(--gem) calc(var(--from) * 100%), transparent 0), repeating-linear-gradient(115deg, var(--gem) 0 2px, transparent 2px 4px) }
.bad b,.swap b,li[class=""] b { color:var(--quiet) }
em { margin-left:8px; font-size:11.5px; font-style:normal; color:#d5ad62 }
.why { margin:auto 0 0; padding-top:12px; border-top:1px solid var(--stroke); font-size:12.5px; line-height:1.5; color:var(--quiet) }
.trash .stone img { filter:grayscale(.8); opacity:.7 }
</style>
