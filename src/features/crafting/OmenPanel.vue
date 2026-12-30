<template>
  <div class="omens" role="group" aria-label="Омены">
    <h2>Омены<small v-if="on.length">включено: {{ on.length }}</small></h2>
    <button v-for="omen in list" :key="omen.name" type="button" :data-peek="omen.name" :aria-label="omen.name" :aria-pressed="on.includes(omen.name)"
      :class="{ wanted: wanted.includes(omen.name), fires: fires?.includes(omen.name), idle: fires && on.includes(omen.name) && !fires.includes(omen.name), fired: fired.includes(omen.name) }"
      @click="emit('toggle', omen.name)">
      <img v-if="spriteFor(omen.name)" :src="spriteFor(omen.name)" alt=""><b v-if="omen.mark">{{ omen.mark }}</b>
    </button>
  </div>
</template>

<script setup lang="ts">
// The omens of the emulator: they are switched on, not thrown at the item, so they stay in sight.
// `fires` are the ones the next action would use, `fired` the ones it just used up.
defineProps<{ on: string[], wanted: string[], fires: string[] | undefined, fired: string[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ toggle: [name: string] }>();
// The two of a pair look alike in the game too, so a letter tells them apart: P for prefixes, S for suffixes.
const list = [
  ...['Exaltation', 'Erasure', 'Annulment', 'Crystallisation', 'Necromancy']
    .flatMap(family => [{ name: `Omen of Sinistral ${family}`, mark: 'P' }, { name: `Omen of Dextral ${family}`, mark: 'S' }]),
  ...['Greater Exaltation', 'Catalysing Exaltation', 'Whittling', 'Light', 'Sanctification', 'Abyssal Echoes'].map(family => ({ name: `Omen of ${family}`, mark: '' })),
];
</script>

<style scoped>
.omens { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; align-content: start; }
h2 { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: baseline; height: 20px; margin: 0; font-size: 13px; }
h2 small { color: var(--accent); font-weight: 400; }
button { position: relative; display: grid; place-items: center; aspect-ratio: 1; padding: 3px; border: 2px solid var(--stroke); border-radius: 10px; background: var(--card); cursor: pointer; transition: opacity .2s; }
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
@media (prefers-reduced-motion: reduce) {
  button { transition: none; }
  button.fired { animation: none; }
}
@container (max-width: 940px) {
  .omens { grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); }
}
</style>
