<template>
  <!-- The choice stands outside the card, so the whole item stays in sight while choosing. -->
  <div class="slot">
    <div class="reveal" role="group" aria-label="Выбери свойство">
      <header>
        <span>Выбери свойство</span>
        <button v-if="echo" type="button" class="again" data-peek="Omen of Abyssal Echoes" @click="emit('again')"><RefreshCw :size="12" /> Перебросить <em>Abyssal Echoes</em></button>
      </header>
      <button v-for="(option, index) in options" :key="index" type="button" class="option" @click="emit('take', index)"
        @pointerenter="emit('peek', option)" @pointerleave="emit('peek')" @focus="emit('peek', option)" @blur="emit('peek')">
        <ModTier :data="data" :item="item" :mod="option" />
        <span class="words"><span class="en">{{ modText(item, option) }}</span><span v-if="option.ru" class="ru">{{ modText(item, option, option.ru ?? '') }}</span></span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// The three choices of the Well of Souls.
import { RefreshCw } from 'lucide-vue-next';

import ModTier from './ModTier.vue';
import { modText } from './sim/item.ts';

import type { CraftData } from './sim/data.ts';
import type { Item, Mod } from './sim/item.ts';

defineProps<{ data: CraftData, item: Item, options: Mod[], echo: boolean }>();
const emit = defineEmits<{ take: [index: number], again: [], peek: [option?: Mod] }>();
</script>

<style scoped>
/* Takes no room of its own: it lies over what is below the card, and nothing jumps. */
.slot { position: relative; z-index: 3; height: 0; }
.reveal { position: absolute; top: 6px; right: 0; left: 0; display: grid; gap: 4px; padding: 6px; border: 1px solid #8fe08f66; border-radius: 14px; background: var(--panel); box-shadow: 0 12px 28px #000b; }
header { display: flex; justify-content: space-between; align-items: center; height: 22px; padding: 0 4px; color: #8fe08f; font-size: 12.5px; font-weight: 700; }
button { font: inherit; color: inherit; border: 1px solid var(--stroke); border-radius: 10px; background: var(--card); cursor: pointer; }
.again { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px; color: var(--muted); font-size: 11.5px; font-weight: 400; }
.again em { color: #8fe08f; font-style: normal; }
.option { display: grid; grid-template-columns: 30px minmax(0, 1fr) 76px; align-items: center; gap: 8px; height: 49px; padding: 0 8px; text-align: left; }
.option:hover, .option:focus-visible { border-color: #8fe08f; background: var(--panel-raised); }
/* The tier goes to the left of the words and the range to their right. */
.option :deep(small) { display: contents; }
.option :deep(small > b) { grid-area: 1 / 1; justify-self: start; }
.option :deep(.ranges) { grid-area: 1 / 3; flex-direction: column; align-items: flex-end; font-size: 11.5px; }
.words { display: grid; grid-area: 1 / 2; min-width: 0; line-height: 1.18; }
.en { display: -webkit-box; overflow: hidden; color: #8fe08f; font-size: 12.5px; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.ru { overflow: hidden; color: var(--muted); font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
</style>
