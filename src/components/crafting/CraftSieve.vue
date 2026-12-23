<template>
  <div class="sieve">
    <p class="goal">
      Ищем <b>{{ sieve.goal }}</b><template v-if="sieve.junk"> + <b class="swap">{{ sieve.junk }}</b></template>
    </p>
    <div class="cards">
      <figure v-for="card in sieve.cards" :key="card.title" :class="card.kind">
        <figcaption><component :is="icons[card.kind]" />{{ card.title }}</figcaption>
        <ul>
          <li v-for="[en, ru, mark] in card.mods" :key="en" :class="mark">
            {{ language === 'EN' ? en : ru }}<em v-if="mark === 'swap'">{{ sieve.badge }}</em>
          </li>
        </ul>
        <small>{{ card.why }}</small>
      </figure>
    </div>
    <small v-if="note">{{ note }}</small>
  </div>
</template>

<script setup lang="ts">
import type { Sieve } from '../../studio/crafting/sieves.ts';
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { Check, Coins, Trash2 } from 'lucide-vue-next';
import { computed } from 'vue';
import { sieves } from '../../studio/crafting/sieves.ts';

const { name = '', data } = defineProps<{ name?: string, data?: Sieve, note?: string, language: ClientLanguage }>();
const icons = { keep: Check, trash: Trash2, sell: Coins };
const sieve = computed(() => data ?? sieves[name]);
</script>

<style scoped>
.sieve { display:grid; gap:12px; min-width:0 }
.goal { margin:0; font-size:17px; color:#eff4ff }
.goal b { color:#85e5c1 }
.goal .swap { color:#ffca74 }
.cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr)); gap:12px }
figure { margin:0; padding:12px 14px; border:2px solid #3f8f76; border-radius:12px; background:#152a2c }
figure.trash { border:2px dashed #94565d; background:#271d27 }
figure.sell { border:2px dashed #8a7650; background:#26231f }
figcaption { display:flex; gap:8px; align-items:center; font-weight:700; color:#85e5c1 }
.trash figcaption { color:#ff9ea6 }
.sell figcaption { color:#ffdaa1 }
li.keep { color:#dceaff }
svg { width:22px; height:22px; flex:none }
ul { list-style:none; margin:10px 0; padding:0; font-size:14px; color:#9fb0ca }
ul li { padding:3px 0 }
.good { color:#85e5c1; font-weight:700 }
.swap { color:#ffca74; font-weight:700 }
.bad { color:#ff9ea6; text-decoration:line-through }
em { margin-left:8px; padding:0 6px; border:1px solid currentcolor; border-radius:8px; font-size:12px; font-style:normal }
small { font-size:13px; color:#adbed5 }
</style>
