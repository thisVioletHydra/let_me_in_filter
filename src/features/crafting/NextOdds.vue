<template>
  <p v-if="hint" ref="odds" class="odds" :class="{ bad: 'bad' in hint }">{{ hint.text }}</p>
  <!-- All the marks in sight on the card, while the vial is in hand: nothing to hover, nothing outside covered. -->
  <ul v-if="hint && 'list' in hint" ref="marks" class="marks" :style="{ top: `${top}px` }"><li v-for="line in hint.list" :key="line">{{ line }}</li></ul>
</template>

<script setup lang="ts">
// Before an orb of annulment or a bone is used: what it can do to this very item.
import { computed, ref, useTemplateRef, watch } from 'vue';

import { forgeItems, forgeRefusal, marksFor, modText, pool, vialClasses, vialRefusal } from './sim/index.ts';
import type { CraftData, Item } from './sim/index.ts';

const props = defineProps<{ data: CraftData, item: Item, held: string, omens: string[] }>();
const sideOf = (family: string) => props.omens.includes(`Omen of Sinistral ${family}`) ? 'p' : props.omens.includes(`Omen of Dextral ${family}`) ? 's' : undefined;

const annulment = computed(() => {
  const affix = sideOf('Annulment');
  const light = props.omens.includes('Omen of Light');
  const mods = props.item.mods.filter(mod => !mod.fractured && (affix === undefined || mod.affix === affix) && (!light || mod.desecrated));
  if (mods.length === 0)
    return undefined;

  const lines = mods.map(mod => mod.hidden ? 'скрытое свойство' : modText(props.item, mod).replaceAll('\n', ', '));

  return { text: `Annulment снимет одно, по ${Math.round(100 / mods.length)}%: ${lines.join(' · ')}` };
});

const bone = computed(() => {
  const affix = sideOf('Necromancy');
  const free = (side: 'p' | 's') => props.item.mods.filter(mod => mod.affix === side).length < 3;
  const sides = (['p', 's'] as const).filter(side => (affix === undefined ? free(side) : side === affix));
  const options = sides.flatMap(side => pool(props.data, props.item, side, 0, true));
  if (options.length === 0 || props.item.rarity !== 'rare')
    return undefined;

  const abyss = options.filter(mod => mod.abyss);
  const names = { p: 'префикс', s: 'суффикс' };
  const groups = new Set(options.map(mod => mod.group)).size;

  return { text: `Кость даст скрытый ${sides.map(side => names[side]).join(' или ')}: на выбор 3 из ${groups} свойств, из них своих у Бездны ${new Set(abyss.map(mod => mod.group)).size}` };
});

const vial = computed(() => {
  const marks = marksFor(props.data, props.item.base, props.held).filter(mark => mark.level <= props.item.level);

  return { text: `Нажми на суффикс: его место займёт одна из ${marks.length} кровавых меток`, list: marks.map(mark => mark.text.replaceAll('\n', ', ')) };
});

// What cannot work on this item says so at once, instead of asking for a click.
const refusal = computed(() => {
  if (forgeItems[props.held])
    return forgeRefusal(props.item, props.held);

  return vialClasses[props.held] ? vialRefusal(props.item, props.held) : undefined;
});

const hint = computed(() => {
  if (refusal.value !== undefined)
    return { text: refusal.value, bad: true };
  if (forgeItems[props.held])
    return { text: forgeItems[props.held]!.mark ? 'Нажми на свойство: на его место встанет метка, потом перекуй у кузнеца' : 'Нажми на свойство: тир поднимется на один' };
  if (vialClasses[props.held])
    return vial.value;
  if (props.held === 'Orb of Annulment')
    return annulment.value;

  return /(?:Jawbone|Rib|Collarbone)$/u.test(props.held) ? bone.value : undefined;
});

// Under the properties where there is room; otherwise over the name of the item, never over its lines' foot.
const odds = useTemplateRef<HTMLElement>('odds');
const marks = useTemplateRef<HTMLElement>('marks');
const top = ref(6);
watch([hint, marks], () => {
  const list = marks.value;
  const words = list?.parentElement?.querySelector<HTMLElement>('.item .words');
  if (!list || !words || !odds.value)
    return;
  const below = odds.value.offsetTop - list.offsetHeight - 6;
  top.value = below >= words.offsetTop + words.offsetHeight ? below : 6;
}, { flush: 'post' });
</script>

<style scoped>
/* At the foot of the card, where the eyes are before a throw. */
.odds { position: absolute; z-index: 2; inset: auto 8px 8px; display: -webkit-box; overflow: hidden; margin: 0; padding: 4px 10px; border: 1px solid var(--stroke); border-radius: 10px; background: #0b0e1af5; text-align: center; font-size: 12px; line-height: 1.35; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.odds.bad { border-color: #e8956a; color: #e8956a; font-size: 13.5px; font-weight: 700; }
.marks { position: absolute; z-index: 3; right: 8px; left: 8px; margin: 0; padding: 4px 10px; border: 1px solid var(--line-hover); border-radius: 10px; background: #0b0e1af5; color: #ff8a98; list-style: none; font-size: 11.5px; line-height: 1.25; text-align: left; pointer-events: none; }
.marks li + li { margin-top: 2px; padding-top: 2px; border-top: 1px solid var(--stroke); }
</style>
