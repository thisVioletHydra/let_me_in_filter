<template>
  <p v-if="hint" class="odds" :class="{ bad: 'bad' in hint }">{{ hint.text }}</p>
</template>

<script setup lang="ts">
// Before an orb of annulment or a bone is used: what it can do to this very item.
import type { CraftData, Item } from './sim/index.ts';

import { computed } from 'vue';
import { contractRefusal, forgeItems, forgeRefusal, isAbyssMark, marksFor, modText, vialClasses, vialRefusal, room } from './sim/index.ts';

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
  if (props.item.mods.some(isAbyssMark))
    return { text: 'Кость заменит метку Бездны. Точный тир заранее неизвестен.' };

  if (affix ? !room(props.item, affix) : !room(props.item, 's') && !room(props.item, 'p'))
    return { text: 'Свободного места нет: кость заменит одно незакреплённое свойство. Варианты раскрытия зависят от того, какое свойство уйдёт.' };

  if (affix)
    return { text: affix === 's' ? 'Кость добавит скрытый суффикс. Варианты появятся при раскрытии.' : 'Кость добавит скрытый префикс. Варианты появятся при раскрытии.' };

  return { text: 'Кость добавит скрытое свойство в свободное место. Варианты появятся при раскрытии.' };
});

const vial = computed(() => {
  const marks = marksFor(props.data, props.item.base, props.held).filter(mark => mark.level <= props.item.level);

  return { text: `Нажми на суффикс: его место займёт одна из ${marks.length} кровавых меток` };
});

// What cannot work on this item says so at once, instead of asking for a click.
const refusal = computed(() => {
  const boneReason = contractRefusal(props.data, props.item, props.held, props.omens)?.ru;
  if (boneReason)
    return boneReason;

  if (forgeItems[props.held])
    return forgeRefusal(props.item, props.held);

  return vialClasses[props.held] ? vialRefusal(props.item, props.held) : undefined;
});

const hint = computed(() => {
  if (refusal.value !== undefined)
    return { text: refusal.value, bad: true };

  if (forgeItems[props.held])
    return { text: forgeItems[props.held]!.mark ? 'Нажми на свойство: на его место встанет метка, потом перекуй у кузнеца' : 'Нажми на свойство: поставится повышающая метка. Перекуй все метки вместе.' };

  if (vialClasses[props.held])
    return vial.value;

  if (props.held === 'Orb of Annulment')
    return annulment.value;

  return /(?:Jawbone|Rib|Collarbone)$/u.test(props.held) ? bone.value : undefined;
});
</script>

<style scoped>
/* At the foot of the card, where the eyes are before a throw. */
.odds { position: absolute; z-index: 2; inset: auto 8px 8px; display: -webkit-box; overflow: hidden; margin: 0; padding: 4px 10px; border: 1px solid var(--stroke); border-radius: 10px; background: #0b0e1af5; text-align: center; font-size: 12px; line-height: 1.35; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.odds.bad { border-color: #e8956a; color: #e8956a; font-size: 13.5px; font-weight: 700; }
</style>
