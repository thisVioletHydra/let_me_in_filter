<template>
  <div class="sieve">
    <p class="goal">
      После алхимии ждём <b>{{ t.goal }}</b> + <b class="swap">{{ t.junk }}</b>
    </p>
    <div class="cards">
      <figure v-for="card in cards" :key="card.title" :class="card.kind">
        <figcaption><component :is="icons[card.kind]" />{{ card.title }}</figcaption>
        <ul>
          <li v-for="[text, mark] in card.mods" :key="text" :class="mark">
            {{ text }}<em v-if="mark === 'swap'">заменим</em>
          </li>
        </ul>
        <small>{{ card.why }}</small>
      </figure>
    </div>
    <small>Зажми Alt, чтобы отличить суффиксы. Мусор продай или отложи. Запиши, сколько жезлов прошло.</small>
  </div>
</template>

<script setup lang="ts">
import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { Check, Coins, Trash2 } from 'lucide-vue-next';
import { computed } from 'vue';

const { language } = defineProps<{ language: ClientLanguage }>();

const icons = { keep: Check, trash: Trash2, sell: Coins };
const texts = {
  EN: {
    goal: '+3 all Spell Skills, +4 one element, or 42%+ more Spell Damage',
    junk: 'a useless suffix',
    all: '+3 to Level of all Spell Skills',
    fire: '+4 to Level of all Fire Spell Skills',
    low: '+1 to Level of all Cold Spell Skills',
    big: '47% more Spell Damage',
    small: '24% more Spell Damage',
    mana: '+80 to maximum Mana',
    int: '+22 to Intelligence',
    regen: '35% increased Mana Regeneration Rate',
    cast: '23% increased Cast Speed',
    crit: '50% increased Critical Hit Chance for Spells',
    life: 'Gain 25 Life per enemy killed',
  },
  RU: {
    goal: '+3 ко всем чарам, +4 к одной стихии или от 42% урона чар',
    junk: 'ненужный суффикс',
    all: '+3 к уровню всех умений чар',
    fire: '+4 к уровню всех умений чар огня',
    low: '+1 к уровню всех умений чар холода',
    big: 'На 47% больше урона от чар',
    small: 'На 24% больше урона от чар',
    mana: '+80 к максимуму маны',
    int: '+22 к интеллекту',
    regen: '35% повышение скорости регенерации маны',
    cast: '23% повышение скорости сотворения чар',
    crit: '50% повышение шанса критического удара для чар',
    life: '+25 здоровья за убийство врага',
  },
};

const t = computed(() => texts[language]);
type Card = { kind: keyof typeof icons, title: string, why: string, mods: string[][] };
const cards = computed((): Card[] => {
  const m = t.value;

  return [
    { kind: 'keep', title: 'Берём: уровни', why: 'Есть уровни и что заменить.', mods: [[m.all, 'good'], [m.mana, ''], [m.cast, ''], [m.int, 'swap']] },
    { kind: 'keep', title: 'Берём: урон', why: 'Урон сильный и есть что заменить.', mods: [[m.big, 'good'], [m.mana, ''], [m.crit, ''], [m.regen, 'swap']] },
    { kind: 'trash', title: 'Мусорка: слабый', why: 'Ни уровней, ни урона.', mods: [[m.low, 'bad'], [m.small, 'bad'], [m.int, ''], [m.life, '']] },
    { kind: 'sell', title: 'Продать: нечего менять', why: 'Оба суффикса полезные, жалко.', mods: [[m.fire, 'good'], [m.mana, ''], [m.cast, 'keep'], [m.crit, 'keep']] },
  ];
});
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
