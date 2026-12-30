<template>
  <section v-if="tablets === null || tablets.length" class="tablets">
    <h3>3 таблички на карту</h3>
    <p v-if="tablets === null">Таблички не нужны.</p>
    <ol v-else>
      <li v-for="(slot, index) in slots" :key="index" :class="{ unknown: !slot }">
        <template v-if="slot">
          <img :src="spriteFor(slot.type)" alt="" draggable="false">
          <span class="name"><ItemText :text="slot.name ?? slot.type" /></span>
          <ModTerm v-for="mod in slot.mods" :key="mod.en" :en="mod.en" :ru="mod.ru" />
          <a :href="purchaseLink(buy(slot), league)" target="_blank" rel="noopener" :aria-label="'Купить ' + (slot.name ?? slot.type)">Трейд<TradeMark /></a>
        </template>
        <template v-else><b>?</b><span>источник не называет</span></template>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ItemText from '../../shared/components/ItemText.vue';
import ModTerm from '../../shared/components/ModTerm.vue';
import TradeMark from '../../shared/components/TradeMark.vue';
import { purchaseLink } from './purchase-link.ts';

type Tablet = { type: string, name?: string, count: number, mods: { en: string, ru: string }[], stats?: number[] };

const props = defineProps<{ tablets: Tablet[] | null, spriteFor: (name: string) => string | undefined, league?: string }>();
// One card per slot of the map device; a slot no source fills stays a question mark.
const slots = computed(() => {
  const filled = (props.tablets ?? []).flatMap(tablet => Array.from({ length: tablet.count }, () => tablet));

  return Array.from({ length: 3 }, (_, index) => filled[index]);
});

function buy(tablet: Tablet) {
  return { label: tablet.name ?? tablet.type, type: tablet.type, price: '', ...(tablet.name ? { name: tablet.name } : {}), ...(tablet.stats ? { stats: tablet.stats } : {}) };
}
</script>

<style scoped>
.tablets { padding: 10px; border: 1px solid var(--line-hover); border-radius: 12px; background: var(--card); }
h3 { margin: 0 0 10px; font-size: 14px; text-align: center; }
p { margin: 0; text-align: center; color: var(--muted); }
ol { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; margin: 0; padding: 0; list-style: none; }
li { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 10px 6px; border-radius: 10px; background: var(--panel); text-align: center; font-size: 12px; }
li.unknown { color: var(--muted); align-content: center; }
li.unknown b { font-size: 28px; }
img { width: 52px; height: 52px; object-fit: contain; }
a { display: inline-flex; align-items: center; gap: 4px; margin-top: auto; }
</style>
