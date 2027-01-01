<template>
  <div v-if="lost" class="result lost" role="alert">
    <p><b>Брик, начинай заново</b><span>{{ lost }}</span></p>
    <button type="button" @click.stop="emit('trash')"><Trash2 :size="17" /> Выбросить</button>
  </div>
  <p v-else v-show="message" class="result" :class="{ bad: !ok }" aria-live="polite">
    <template v-if="ok && outcome">
      <template v-for="(name, index) in [outcome.name, ...outcome.omens]" :key="name">
        <i v-if="index">+</i><img v-if="spriteFor(name)" :src="spriteFor(name)" :alt="name" :data-peek="name"><span v-else>{{ name }}</span>
      </template>
      <i>→</i>{{ outcome.name === 'Orb of Annulment' ? message : outcome.added.join(', ') || message }}
    </template>
    <template v-else>{{ message }}</template>
  </p>
</template>

<script setup lang="ts">
// What the last action did, written on the item where the eyes already are. With omens it reads
// as a sum: orb + omens → what came of it. A lost craft takes the same place, larger.
import type { Outcome } from './omen-feedback.ts';

import { Trash2 } from 'lucide-vue-next';

defineProps<{ message: string, ok: boolean, lost: string | undefined, outcome: Outcome | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ trash: [] }>();
</script>

<style scoped>
/* Laid over the foot of the card, so it never moves anything. */
.result { position: absolute; inset: auto 8px 8px; max-height: 46px; overflow: auto; margin: 0; padding: 4px 10px; font-size: 12.5px; line-height: 1.4; border-radius: 10px; background: #0b0e1ae6; text-align: center; }
.result.bad { color: #e8956a; }
.lost { display: flex; align-items: center; gap: 10px; max-height: 96px; border: 2px solid #e8956a; text-align: left; }
.lost p { flex: 1; margin: 0; font-size: 12.5px; line-height: 1.35; }
.lost b { display: block; color: #e8956a; font-size: 17px; }
.lost button { display: inline-flex; flex: none; align-items: center; gap: 6px; padding: 6px 12px; border: 1px solid #e8956a; border-radius: 12px; background: var(--card); color: #e8956a; font: inherit; cursor: pointer; }
img { width: 22px; height: 22px; object-fit: contain; vertical-align: middle; }
i { margin: 0 5px; color: var(--muted); font-style: normal; }
</style>
