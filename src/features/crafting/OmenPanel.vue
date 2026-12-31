<template>
  <div class="omens" role="group" aria-label="Омены">
    <h2><span><Sparkles :size="15" /> Омены</span><small v-if="count">включено: {{ count }}</small></h2>
    <fieldset v-for="group in shown" :key="group.name" class="folder">
      <legend>{{ group.name }}</legend>
      <button v-for="omen in group.list" :key="omen.name" type="button" :data-peek="omen.name" :aria-label="omen.name" :aria-pressed="on.includes(omen.name)"
        :class="{ wanted: wanted.includes(omen.name), fires: fires?.includes(omen.name), idle: fires && on.includes(omen.name) && !fires.includes(omen.name), fired: fired.includes(omen.name) }"
        @click="emit('toggle', omen.name)">
        <img v-if="spriteFor(omen.name)" :src="spriteFor(omen.name)" alt=""><Check v-if="on.includes(omen.name)" class="selected" :size="12" /><b v-if="omen.mark">{{ omen.mark }}</b>
      </button>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
// The omens of the emulator: they are switched on, not thrown at the item, so they stay in sight.
// `fires` are the ones the next action would use, `fired` the ones it just used up.
import { Check, Sparkles } from 'lucide-vue-next';
import { computed } from 'vue';
import { jewellery } from './sim/index.ts';

const props = defineProps<{ cls: string, on: string[], wanted: string[], fires: string[] | undefined, fired: string[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ toggle: [name: string] }>();
// Each folder holds what changes one action (see sim/engine.ts and sim/materials.ts). The two of a pair
// look alike in the game too, so a letter tells them apart: P for prefixes, S for suffixes.
const pair = (family: string) => [{ name: `Omen of Sinistral ${family}`, mark: 'P' }, { name: `Omen of Dextral ${family}`, mark: 'S' }];
const single = (...families: string[]) => families.map(family => ({ name: `Omen of ${family}`, mark: '' }));
const groups = [
  { name: 'Exalted', list: [...pair('Exaltation'), ...single('Greater Exaltation', 'Catalysing Exaltation')] },
  { name: 'Chaos', list: [...pair('Erasure'), ...single('Whittling')] },
  { name: 'Annulment', list: [...pair('Annulment'), ...single('Light')] },
  { name: 'Essence', list: pair('Crystallisation') },
  { name: 'Divine', list: single('Sanctification', 'the Blessed') },
  { name: 'Abyss', list: [...pair('Necromancy'), ...single('Abyssal Echoes')] },
];
// What cannot work on this kind of item is not shown: only jewellery takes catalyst quality.
const shown = computed(() => groups.map(group => ({ ...group, list: group.list.filter(omen => omen.name !== 'Omen of Catalysing Exaltation' || jewellery.includes(props.cls)) })));
const count = computed(() => shown.value.flatMap(group => group.list).filter(omen => props.on.includes(omen.name)).length);
</script>

<style scoped>
.omens { display: contents; }
/* A folder as on a phone: a rounded frame with its name set into the line. */
.folder { display: flex; gap: 4px; min-width: 0; margin: 0; padding: 2px 6px 6px; border: 1px solid var(--stroke); border-radius: 12px; }
legend { padding: 0 5px; color: var(--muted); font-size: 11px; line-height: 14px; }
h2 { flex-basis: 100%; display: flex; justify-content: space-between; align-items: baseline; height: 20px; margin: 0; font-size: 13px; }
h2 span { display: inline-flex; align-items: center; gap: 6px; }
h2 span svg { color: var(--accent); }
.selected { position: absolute; left: 1px; top: 1px; border-radius: 50%; background: #f08a24; color: #121212; }
h2 small { color: var(--accent); font-weight: 400; }
button { position: relative; display: grid; place-items: center; width: 36px; height: 36px; padding: 2px; border: 2px solid var(--stroke); border-radius: 10px; background: var(--card); cursor: pointer; transition: opacity .2s; }
button.wanted { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-wash); }
/* Switched on: an orange frame, as the owner asked. */
button[aria-pressed="true"] { border-color: #f08a24; background: #f08a2422; box-shadow: 0 0 0 1px #f08a24; }
button.fires[aria-pressed="true"] { box-shadow: 0 0 0 2px #f08a24, 0 0 10px #f08a24; }
button.idle { opacity: .35; }
/* Used up: the frame lights once and goes out. */
button.fired { animation: fired 1.1s ease-out; }
@keyframes fired { 0%, 30% { border-color: #ffc069; box-shadow: 0 0 12px 2px #f08a24; } }
img { width: 100%; height: 100%; object-fit: contain; }
b { position: absolute; right: 2px; bottom: 0; color: var(--text); font-size: 10px; text-shadow: 0 0 3px #000, 0 0 3px #000; }
@media (max-width: 800px) { button { width: 44px; height: 44px; } .folder { flex-wrap: wrap; } }
@media (prefers-reduced-motion: reduce) {
  button { transition: none; }
  button.fired { animation: none; }
}
</style>
