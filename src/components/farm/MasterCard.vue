<template>
  <aside v-if="setups.length && current" class="master-card" :class="name?.toLowerCase()" :style="{ '--art': art }" :aria-label="'Мастер Атласа: ' + name">
    <div class="emblems" role="group" aria-label="Мастера Атласа">
      <button v-for="master in masters" :key="master" type="button" :disabled="!setupOf.has(master)" :aria-pressed="master === name" :aria-label="master" @click="chosen = master">
        <img :src="base + master.toLowerCase() + '-emblem.webp'" alt="" draggable="false">
      </button>
    </div>
    <div class="who" tabindex="0">
      <b lang="en">{{ titles[name ?? ''] }}</b>
      <small>Таланты: {{ current.talents.length }} из 4</small>
      <span class="tip">
        <span v-if="current.ours">Наш подбор по описанию таланта, не чей-то совет.</span>
        <span v-if="current.note">{{ current.note }}</span>
        <a v-if="current.source" :href="current.source.url" target="_blank" rel="noopener">{{ current.source.title }} ↗</a>
      </span>
    </div>
    <ul>
      <li v-for="talent in grid" :key="talent.name" :class="{ picked: current.talents.includes(talent.name) }" tabindex="0">
        <img :src="base + talent.icon + '.webp'" alt="" draggable="false">
        <span lang="en">{{ talent.name }}</span>
        <span class="tip" role="tooltip"><b>{{ talent.ru }}</b><span v-for="line in talent.stats" :key="line">{{ line }}</span></span>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import data from '../../data/atlas-masters.json';

type Setup = { talents: string[], note?: string, ours?: boolean, source?: { title: string, url: string } };

// One window for every master a route needs; the emblems on top switch between them.
const props = defineProps<{ setups: Setup[] }>();
const talents: Record<string, { master: string, tier: number, icon: string, ru: string, stats: string[] }> = data;
const base = import.meta.env.BASE_URL + 'farm-guides/masters/';
const masters = ['Doryani', 'Hilda', 'Jado'];
const titles: Record<string, string> = { Doryani: 'Doryani\'s Science', Hilda: 'Hilda\'s Hunting', Jado: 'Jado\'s Spycraft' };
const screens: Record<string, number[]> = { Jado: [3, 2, 1, 5, 6, 4, 7, 9, 8, 12, 10, 11], Doryani: [3, 1, 2, 5, 4, 6, 8, 9, 7, 12, 10, 11] };
const setupOf = computed(() => new Map(props.setups.flatMap(setup => {
  const master = talents[setup.talents[0] ?? '']?.master;

  return master ? [[master, setup] as const] : [];
})));
const chosen = ref('');
const name = computed(() => setupOf.value.has(chosen.value) ? chosen.value : [...setupOf.value.keys()][0]);
const current = computed(() => setupOf.value.get(name.value ?? ''));
const art = computed(() => `url("${base}${name.value?.toLowerCase()}.webp")`);
// The whole tree of the master, three talents per rank as in the game.
const grid = computed(() => Object.entries(talents)
  .filter(([, talent]) => talent.master === name.value)
  .map(([key, talent]) => ({ name: key, ...talent }))
  .sort((a, b) => slot(a.icon) - slot(b.icon)));

// The order of the icons on the master screen in the game; Hilda's has not been checked against it.
function slot(icon: string): number {
  const keystone = Number(icon.split('Keystone')[1]);
  const order = screens[icon.split('Keystone')[0] ?? ''];

  return order ? order.indexOf(keystone) : keystone;
}
</script>

<style scoped>
.master-card { --glow: #ff9d2e; --ink: #ffd190; --tint: sepia(1) saturate(5) hue-rotate(-12deg) brightness(1.15); position: relative; isolation: isolate; display: grid; justify-items: center; align-content: start; gap: 12px; padding: 14px 12px; border: 2px solid #4a4238; border-radius: 6px; background: #14110f; box-shadow: inset 0 0 0 1px #000, inset 0 0 30px #000a; }
.master-card::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--art) center top / cover no-repeat; opacity: .16; }
.master-card.doryani { --glow: #e02b22; --ink: #ff8d84; --tint: sepia(1) saturate(9) hue-rotate(-42deg) brightness(.8); }
.emblems { display: flex; gap: 10px; }
.emblems button { padding: 2px; border: 2px solid #3d372f; border-radius: 50%; background: #0b0a09; line-height: 0; cursor: pointer; }
.emblems button:disabled { cursor: default; opacity: .35; }
.emblems img { width: 50px; height: 50px; filter: grayscale(1) brightness(.6); }
.emblems button:not(:disabled) img { filter: grayscale(1) brightness(1); }
.emblems button[aria-pressed=true] { border-color: #e3c878; box-shadow: 0 0 12px #e3c87888; }
.emblems button[aria-pressed=true] img { filter: sepia(1) saturate(2.4) brightness(1.15); }
.who { position: relative; display: grid; justify-items: center; color: #e8dfc8; }
.who b { font-size: 18px; font-variant: small-caps; letter-spacing: .04em; }
.who small { color: var(--muted); }
ul { display: grid; grid-template-columns: repeat(3, 84px); gap: 10px 8px; margin: 0; padding: 0; list-style: none; }
li { position: relative; display: grid; justify-items: center; align-content: start; gap: 3px; font-size: 10.5px; line-height: 1.2; text-align: center; color: var(--muted); }
li img { width: 58px; height: 58px; border: 2px solid #3d372f; border-radius: 4px; box-shadow: 0 2px 6px #000c; filter: brightness(.5); }
li.picked { color: var(--ink); font-weight: 600; }
li.picked img { border-color: #c9ab63; box-shadow: 0 0 12px var(--glow); filter: var(--tint); }
.tip { display: none; position: absolute; top: calc(100% + 4px); left: 50%; translate: -50% 0; z-index: 3; width: 240px; padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); font-size: 12.5px; font-weight: 400; color: var(--text); text-align: left; box-shadow: 0 10px 28px #0008; }
li:nth-child(3n+1) .tip { left: 0; translate: none; }
li:nth-child(3n) .tip { left: auto; right: 0; translate: none; }
.tip:empty { visibility: hidden; }
:is(li, .who):is(:hover, :focus-within) .tip { display: grid; gap: 6px; }
</style>
